/- Relational model of workbook/src/document/graph.ts.
   Ids are natural numbers. edge x y means cell x reads input y.
   The model records DFS frame completion, abstracting from sibling order
   and duplicate edges. On return from a frame each input has either
   finished or is still on the active stack. A back edge is represented by
   its closing pair. The TypeScript tests also check every intermediate id.
   This models completed traversals, not termination of the TypeScript loop. -/
namespace MathTS.Struct.Workbook

abbrev Graph := Nat → Nat → Bool

inductive Path (edge : Graph) : Nat → Nat → Prop where
  | one {x y} : edge x y → Path edge x y
  | cons {x y z} : edge x y → Path edge y z → Path edge x z

def Acyclic (edge : Graph) := ∀ x, ¬ Path edge x x

inductive Stack (edge : Graph) : Nat → List Nat → Prop where
  | root (x) : Stack edge x []
  | enter {x y ancestors} :
      Stack edge x ancestors → edge x y → Stack edge y (x :: ancestors)

def detectCyclesAt (edge : Graph) (x : Nat) (ancestors : List Nat) :=
  ((x :: ancestors).filter (edge x)).map (fun y => (x, y))

inductive DFS (edge : Graph) : List Nat → List (Nat × Nat) → Prop where
  | empty : DFS edge [] []
  | finish {order reports x ancestors} :
      DFS edge order reports →
      x ∉ order →
      Stack edge x ancestors →
      (∀ y, edge x y → y ∈ order ∨ y ∈ x :: ancestors) →
      DFS edge (order ++ [x]) (reports ++ detectCyclesAt edge x ancestors)

variable {edge : Graph} {order : List Nat} {reports : List (Nat × Nat)}

theorem detectCycles_extend {a b c : Nat} (p : Path edge a b) (h : edge b c) :
    Path edge a c := by
  induction p with
  | one e => exact .cons e (.one h)
  | cons e _ ih => exact .cons e (ih h)

theorem detectCycles_ancestor {x y : Nat} {ancestors : List Nat}
    (stack : Stack edge x ancestors) (m : y ∈ ancestors) : Path edge y x := by
  induction stack with
  | root => contradiction
  | @enter p c _ _ e ih =>
    rcases List.mem_cons.mp m with rfl | earlier
    · exact .one e
    · exact detectCycles_extend (ih earlier) e

theorem detectCycles_sound (run : DFS edge order reports)
    {x y : Nat} (m : (x, y) ∈ reports) : Path edge x x := by
  induction run with
  | empty => contradiction
  | @finish done old cell ancestors _ _ stack _ ih =>
    rcases List.mem_append.mp m with previous | newReport
    · exact ih previous
    · obtain ⟨target, hm, pair⟩ := List.mem_map.mp newReport
      cases pair
      obtain ⟨member, reads⟩ := List.mem_filter.mp hm
      rcases List.mem_cons.mp member with rfl | earlier
      · exact .one reads
      · exact .cons reads (detectCycles_ancestor stack earlier)

theorem topologicalSort_unique (run : DFS edge order reports) : order.Nodup := by
  induction run with
  | empty => exact List.nodup_nil
  | finish _ fresh _ _ ih =>
    apply List.nodup_append.mpr
    refine ⟨ih, by simp, ?_⟩
    intro a ha b hb
    rw [List.mem_singleton] at hb
    subst b
    exact fun eq => fresh (eq ▸ ha)

theorem topologicalSort_input (run : DFS edge order reports) (clean : reports = [])
    {x y : Nat} (m : x ∈ order) (reads : edge x y) :
    y ∈ order ∧ order.idxOf y < order.idxOf x := by
  induction run with
  | empty => contradiction
  | @finish done old cell ancestors _ fresh _ scanned ih =>
    obtain ⟨prev, noneHere⟩ := List.append_eq_nil_iff.mp clean
    rcases List.mem_append.mp m with previous | current
    · obtain ⟨hy, hlt⟩ := ih prev previous
      exact ⟨List.mem_append_left _ hy, by simpa [List.idxOf_append, hy, previous]⟩
    · rw [List.mem_singleton] at current
      subst cell
      rcases scanned y reads with hy | active
      · refine ⟨List.mem_append_left _ hy, ?_⟩
        simpa [List.idxOf_append, hy, fresh] using List.idxOf_lt_length_of_mem hy
      · have bad : (x,y) ∈ detectCyclesAt edge x ancestors :=
          List.mem_map.mpr ⟨y, List.mem_filter.mpr ⟨active, reads⟩, rfl⟩
        rw [noneHere] at bad
        contradiction

theorem topologicalSort_path (run : DFS edge order reports) (clean : reports = [])
    {x y : Nat} (m : x ∈ order) (p : Path edge x y) :
    order.idxOf y < order.idxOf x := by
  induction p with
  | one reads => exact (topologicalSort_input run clean m reads).2
  | cons reads _ ih =>
    obtain ⟨hy, hlt⟩ := topologicalSort_input run clean m reads
    exact Nat.lt_trans (ih hy) hlt

/- The outer root loop must visit every cell with outgoing dependencies.
   Missing references can appear as sinks and do not create cycles. -/
theorem detectCycles_empty_iff (run : DFS edge order reports)
    (complete : ∀ x y, edge x y → x ∈ order) : reports = [] ↔ Acyclic edge := by
  constructor
  · intro clean x path
    have m : x ∈ order := by
      cases path with
      | one reads => exact complete _ _ reads
      | cons reads _ => exact complete _ _ reads
    exact Nat.lt_irrefl _ (topologicalSort_path run clean m path)
  · intro dag
    apply List.eq_nil_iff_forall_not_mem.mpr
    rintro ⟨x, y⟩ m
    exact dag x (detectCycles_sound run m)

/- With all references resolved, the completed ids are exactly the cells. -/
theorem topologicalSort_valid (run : DFS edge order reports) (dag : Acyclic edge)
    (cells : List Nat) (completed : ∀ x, x ∈ order ↔ x ∈ cells)
    (owners : ∀ x y, edge x y → x ∈ cells) :
    order.Nodup ∧ (∀ x, x ∈ cells → x ∈ order) ∧
      ∀ x y, edge x y → order.idxOf y < order.idxOf x := by
  have all : ∀ x y, edge x y → x ∈ order := fun x y e => (completed x).mpr (owners x y e)
  have clean := (detectCycles_empty_iff run all).mpr dag
  exact ⟨topologicalSort_unique run, fun x => (completed x).mpr,
    fun x y e => (topologicalSort_input run clean (all x y e) e).2⟩

/- Multi-source reverse traversal. Every edit initially invalidates its owner.
   Visiting a stale input propagates invalidation to each of its dependents. -/
inductive Stale (edge : Graph) (changed : Nat → Prop) : Nat → Prop where
  | edit {x} : changed x → Stale edge changed x
  | dependent {x y} : edge x y → Stale edge changed y → Stale edge changed x

theorem getDependentsOfMany_stale {changed : Nat → Prop} {x y : Nat}
    (p : Path edge x y) (edit : changed y) : Stale edge changed x := by
  induction p with
  | one e => exact .dependent e (.edit edit)
  | cons e _ ih => exact .dependent e (ih edit)

theorem getDependentsOfMany_sound {changed : Nat → Prop} {x : Nat}
    (h : Stale edge changed x) : changed x ∨ ∃ y, changed y ∧ Path edge x y := by
  induction h with
  | edit direct => exact .inl direct
  | dependent e _ ih =>
    right
    rcases ih with direct | ⟨y, edit, path⟩
    · exact ⟨_, direct, .one e⟩
    · exact ⟨y, edit, .cons e path⟩

end MathTS.Struct.Workbook
