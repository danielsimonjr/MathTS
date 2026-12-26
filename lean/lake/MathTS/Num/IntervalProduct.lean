import MathTS.Num.IntervalSpacing

namespace MathTS.Num.Interval.Rounding

open Float.Model Float.Model.UnpackedFloat

/-- An unsigned nonzero finite binary64 value m * 2^(i-1074).
    The least exponent covers subnormals and the first normal binade. -/
def ValidParts (m i : Nat) : Prop :=
  0 < m ∧ m < 2^53 ∧ i ≤ 2045 ∧ (2^52 ≤ m ∨ i = 0)

def exponent (i : Nat) := (i : Int) - 1074

theorem sign_pos (p : BitVec 11) (f : BitVec 52) :
    unpackSign (spec := Format.binary64) (packComponents _ .positive p f) = 0#1 := by
  ext i hi
  have i0 : i = 0 := by omega
  subst i
  simp [unpackSign, packComponents, Format.binary64, Sign.toBitVec]
  rw [BitVec.getLsbD_append, BitVec.getLsbD_append]
  rfl

theorem unpack_parts (z : F) (h : z.isFinite) :
    (∃ s, z.unpack = .zero s) ∨
    ∃ (s : Sign) (m i : Nat) (v : ValidParts m i),
      z.unpack = .finite s m (exponent i) v.1 := by
  unfold Float.Model.isFinite at h
  unfold Float.Model.unpack UnpackedFloat.unpack at h ⊢
  dsimp only at h ⊢
  generalize unpackExponent (spec := Format.binary64) z.toBits.toBitVec = p at h ⊢
  let f : BitVec 52 := unpackMantissa (spec := Format.binary64) z.toBits.toBitVec
  have pf : p.toNat < 2048 := p.isLt
  have ff : f.toNat < 2^52 := f.isLt
  split
  · rename_i hp
    simp only [hp, ite_true] at h
    split at h <;> contradiction
  · rename_i hp
    split
    · rename_i p0
      split
      · exact .inl ⟨_,rfl⟩
      · rename_i nz
        have fn : f.toNat ≠ 0 := fun eq => nz (BitVec.toNat_inj.mp eq)
        refine .inr ⟨Sign.ofBitVec (unpackSign (spec:=Format.binary64) z.toBits.toBitVec), f.toNat, 0, by unfold ValidParts; omega, ?_⟩
        rw [p0]
        rfl
    · rename_i p0
      have pn : p.toNat ≠ 0 := fun eq => p0 (BitVec.toNat_inj.mp eq)
      have px : p.toNat ≠ 2047 := fun eq => hp (BitVec.toNat_inj.mp eq)
      have v : ValidParts (1#1 ++ f).toNat (p.toNat - 1) := by
        rw [BitVec.toNat_append_eq_mul_add]
        change ValidParts (1 * 2^52 + f.toNat) _
        unfold ValidParts
        omega
      refine .inr ⟨Sign.ofBitVec (unpackSign (spec:=Format.binary64) z.toBits.toBitVec),_,_,v,?_⟩
      rw [show (p.toNat : Int) - (↑Format.binary64.exponentBias + (52:Nat)) =
            exponent (p.toNat - 1) by
        change (p.toNat : Int) - 1075 = (↑(p.toNat - 1) : Int) - 1074
        omega]

def posValue (m i : Nat) (v : ValidParts m i) : F :=
  Float.Model.pack (.finite .positive m (exponent i) v.1)

theorem pos_bits {m i : Nat} (v : ValidParts m i) :
    (posValue m i v).toBits.toBitVec =
      packComponents Format.binary64 .positive
        (BitVec.ofNat 11 (if m < 2^52 then 0 else i+1)) (BitVec.ofNat 52 m) := by
  change UnpackedFloat.pack Format.binary64 (.finite .positive m (exponent i) v.1) = _
  rw [UnpackedFloat.pack]
  have lower := Nat.le_log2 (n := m) (k := 52) (by have := v.1; omega)
  have upper := (Nat.log2_lt (n := m) (k := 53) (by have := v.1; omega)).mpr v.2.1
  have bias : (exponent i + Format.binary64.exponentBias +
      Format.binary64.mantissaBitsWithoutImplicit).toNat = i + 1 := by
    change ((i : Int)-1074 + 1023 + 52).toNat = _
    omega
  dsimp only
  rw [bias]
  have bound : ¬ 2^Format.binary64.exponentBits ≤ i + 1 + 1 := by
    change ¬ 2048 ≤ _
    have := v.2.2.1
    omega
  rw [ite_eq_right bound]
  change (if m.log2 + 1 = 53 then _ else _) = _
  split <;> split <;> first | omega | rfl

theorem pos_nat {m i : Nat} (v : ValidParts m i) :
    (posValue m i v).toBits.toNat = i * 2^52 + m := by
  change (posValue m i v).toBits.toBitVec.toNat = _
  rw [pos_bits]
  change (0#1 ++ BitVec.ofNat 11 (if m < 2^52 then 0 else i+1) ++ BitVec.ofNat 52 m).toNat = _
  rw [BitVec.toNat_append_eq_mul_add, BitVec.toNat_append_eq_mul_add,
      BitVec.toNat_ofNat, BitVec.toNat_ofNat, BitVec.toNat_ofNat]
  unfold ValidParts at v
  split <;> omega

theorem pos_unpack {m i : Nat} (v : ValidParts m i) :
    (posValue m i v).unpack = .finite .positive m (exponent i) v.1 := by
  unfold Float.Model.unpack
  rw [pos_bits]
  unfold UnpackedFloat.unpack
  simp only [unpackMantissa_packComponents, unpackExponent_packComponents, sign_pos]
  have up := v
  unfold ValidParts at up
  have small : (if m < 2^52 then 0 else i+1) < 2047 := by split <;> omega
  have neq : BitVec.ofNat 11 (if m < 2^52 then 0 else i+1) ≠ -1#11 := by
    rw [ne_eq,← BitVec.toNat_inj, BitVec.toNat_ofNat]
    change ¬ _ = 2047
    omega
  by_cases hm : m < 2^52
  · have hi : i = 0 := by omega
    have hn : BitVec.ofNat 52 m ≠ 0#52 := by
      rw [ne_eq,← BitVec.toNat_inj,BitVec.toNat_ofNat]; change ¬ _ = 0; omega
    simp only [hm, ite_true]
    change (if h : BitVec.ofNat 52 m = 0#52 then _ else _) = _
    rw [dite_eq_right hn]
    congr 1
    · exact (BitVec.toNat_ofNat m 52).trans (Nat.mod_eq_of_lt hm)
    · rw [hi]; rfl
  · have nz : BitVec.ofNat 11 (i+1) ≠ 0#11 := by
      rw [ne_eq,← BitVec.toNat_inj,BitVec.toNat_ofNat]; change ¬ _ = 0; omega
    rw [ite_eq_right neq]
    simp only [ite_eq_right hm, ite_eq_right nz]
    congr 1
    · rw [BitVec.toNat_append_eq_mul_add, BitVec.toNat_ofNat]
      change 1 * 2^52 + m % 2^52 = m
      omega
    · rw [BitVec.toNat_ofNat]
      change _ - (1075:Int) = (i:Int) - 1074
      omega

def decodePositive (bits : Nat) :=
  let p : Nat := bits / 2^52
  let m := if p == 0 then bits % 2^52 else bits % 2^52 + 2^52
  let e := if p == 0 then -1074 else (p : Int) - 1075
  Rat.divInt (Int.ofNat (m <<< e.toNat)) (Int.ofNat (1 <<< (-e).toNat))

theorem index_of_parts {m i : Nat} (v : ValidParts m i) :
    ((Int.ofNat ((i * 2^52 + m) / 2^52)) - 1).toNat = i := by
  unfold ValidParts at v
  simp only [Int.ofNat_eq_natCast]
  omega

theorem value_of_parts {m i : Nat} (v : ValidParts m i) :
    decodePositive (i*2^52+m) = lattice i * (m : Rat) := by
  let p := (i*2^52+m)/2^52
  have em : (if p == 0 then (i*2^52+m)%2^52 else (i*2^52+m)%2^52 + 2^52) = m := by
    simp only [beq_iff_eq, p]
    unfold ValidParts at v
    split <;> omega
  have ee : (if p == 0 then -1074 else (p : Int) - 1075) = exponent i := by
    simp only [beq_iff_eq,p,exponent]
    unfold ValidParts at v
    split <;> omega
  unfold decodePositive
  dsimp only
  rw [em,ee]
  exact decode_scaled _ _ _ (by unfold exponent; omega)

theorem unpack_decode (z : F) (hf : z.isFinite) :
    toRat z = some (if z.toBits >>> 63 == 0 then decodePositive z.abs.toBits.toNat
                     else -decodePositive z.abs.toBits.toNat) := by
  unfold toRat guard
  rw [ite_eq_left hf]
  dsimp only [pure,bind,Option.bind,decodePositive]
  split <;> first | rfl | (rw [Rat.neg_divInt]; rfl)

theorem pos_rat {m i : Nat} (v : ValidParts m i) :
    toRat (posValue m i v) = some (lattice i * (m : Rat)) := by
  have hf : (posValue m i v).isFinite := by
    unfold Float.Model.isFinite
    rw [pos_unpack]
    rfl
  have ab : (posValue m i v).abs = posValue m i v := by
    unfold Float.Model.abs
    rw [pos_unpack]
    rfl
  have sign : (posValue m i v).toBits >>> 63 = 0 := by
    apply UInt64.toNat_inj.mp
    rw [UInt64.toNat_shiftRight, pos_nat, Nat.shiftRight_eq_div_pow]
    unfold ValidParts at v
    change _ / 2^63 = 0
    omega
  rw [unpack_decode _ hf, sign, ab, pos_nat, value_of_parts v]
  rfl

theorem abs_rat (z : F) (r : Rat) (hf : z.isFinite) (hr : toRat z = some r)
    {m i : Nat} (v : ValidParts m i) (ab : z.abs = posValue m i v) :
    magnitude r = lattice i * (m : Rat) ∧ gap z = lattice i := by
  rw [unpack_decode z hf, ab, pos_nat, value_of_parts v] at hr
  have eq := Option.some.inj hr
  have pos := Rat.mul_nonneg (Rat.le_of_lt (lattice_pos i)) (Rat.natCast_nonneg (a:=m))
  constructor
  · unfold magnitude
    split at eq <;> grind
  · unfold gap
    rw [ab,pos_nat]
    dsimp only
    rw [index_of_parts v]
    rfl

theorem target (m : Nat) (e : Int) :
    Format.binary64.targetExponent (totalExponent m e) =
      max ((m.log2 : Int) + e - 52) (-1074) := by
  change max ((m.log2 : Int) + 1 + e - 53) (-1074) = _
  omega

theorem final_shift (m i : Nat) (h : m < 2^53) :
    shiftToTargetExponent Format.binary64 m (exponent i) .exact =
      (ExtendedMantissa.ofMantissaAndAccuracy m .exact, exponent i) := by
  have lt : m.log2 < 53 := by
    by_cases z : m = 0
    · subst m; decide
    · exact (Nat.log2_lt z).mpr h
  unfold shiftToTargetExponent
  rw [target]
  unfold shiftToExponent
  have eq : (max ((m.log2 : Int) + exponent i - 52) (-1074) - exponent i).toNat = 0 := by
    unfold exponent
    omega
  dsimp only
  rw [eq,Int.natCast_zero,Int.add_zero]
  rfl

theorem initial_shift {m i : Nat} (v : ValidParts m i) :
    shiftToTargetExponent Format.binary64 (m*2^52) (exponent i + (-104)) .exact =
      (Mantissa.shifted (m*2^52) (104 - min i 52), exponent (i-52)) := by
  unfold shiftToTargetExponent
  rw [target]
  have prod : m * 2^52 ≠ 0 := Nat.ne_of_gt (Nat.mul_pos v.1 (by decide))
  have up := (Nat.log2_lt (k:=105) prod).mpr (by have := v.2.1; omega)
  have low : 104 ≤ (m*2^52).log2 ∨ i = 0 := by
    rcases v.2.2.2 with h | h
    · exact .inl ((Nat.le_log2 prod).mpr (by omega))
    · exact .inr h
  unfold shiftToExponent
  have eq : (max (((m*2^52).log2 : Int) + (exponent i + (-104)) - 52) (-1074)
      - (exponent i + (-104))).toNat = 104 - min i 52 := by
    unfold exponent
    omega
  dsimp only
  rw [eq]
  congr 1
  unfold exponent
  omega

def delta (m i : Nat) := (Mantissa.shifted (m*2^52) (104 - min i 52)).roundedMantissa

theorem delta_exact (m i : Nat) (h : 52 ≤ i) : delta m i = m := by
  have err := Mantissa.shift_bound (m*2^52) (104-min i 52)
  change 2 * Mantissa.dist (delta m i * 2^(104-min i 52)) (m*2^52) ≤ 2^(104-min i 52) at err
  unfold Mantissa.dist at err
  rw [Nat.min_eq_right h] at err
  omega

theorem delta_valid {m i : Nat} (v : ValidParts m i) :
    delta m i = 0 ∨ ValidParts (delta m i) (i-52) := by
  have err := Mantissa.shift_bound (m*2^52) (104-min i 52)
  change 2 * Mantissa.dist (delta m i * 2^(104-min i 52)) (m*2^52) ≤ 2^(104-min i 52) at err
  unfold Mantissa.dist at err
  by_cases normal : 52 ≤ i
  · rw [delta_exact m i normal]
    unfold ValidParts at v ⊢
    omega
  · have lo := Nat.pow_le_pow_right (n:=2) (by decide) (show 53 ≤ 104 - min i 52 by omega)
    have small : delta m i ≤ 2^52 := by
      by_cases h : 2^52 + 1 ≤ delta m i
      · have p := Nat.mul_le_mul_right (2^(104-min i 52)) h
        have := v.2.1
        omega
      · omega
    unfold ValidParts
    omega

theorem eps_unpack : eps.unpack = .finite .positive (2^52) (-104) (by decide) := by
  rfl

def emit (y j : Nat) : UnpackedFloat :=
  if h : y = 0 then .zero .positive else .finite .positive y (exponent j) (Nat.pos_of_ne_zero h)

theorem product_decode {m i : Nat} (v : ValidParts m i) :
    toRat (posValue m i v * eps) = some (lattice (i-52) * (delta m i : Rat)) := by
  change toRat (Float.Model.pack (UnpackedFloat.mul Format.binary64
    (posValue m i v).unpack eps.unpack)) = _
  rw [pos_unpack, eps_unpack, UnpackedFloat.mul, roundWithAccuracy, initial_shift v]
  have h : delta m i < 2^53 := by
    rcases delta_valid v with hz | hv
    · omega
    · exact hv.2.1
  dsimp only
  unfold delta at h
  rw [final_shift _ _ h]
  change toRat (Float.Model.pack (emit (delta m i) (i-52))) = _
  unfold emit
  rcases delta_valid v with hz | hv
  · rw [dite_eq_left hz, hz, show ((0:Nat) : Rat) = 0 by rfl, Rat.mul_zero]
    decide +kernel
  · rw [dite_eq_right (Nat.ne_of_gt hv.1)]
    exact pos_rat hv

theorem lattice_mul (i : Nat) :
    lattice i = lattice (i-52) * ((2^(min i 52) : Nat) : Rat) := by
  unfold lattice
  rw [Nat.one_shiftLeft, Nat.one_shiftLeft, Nat.one_shiftLeft, Rat.divInt_eq_div, Rat.divInt_eq_div]
  simp only [Int.ofNat_eq_natCast, Rat.intCast_natCast]
  have h : 2^i = 2^(i-52) * 2^(min i 52) := by
    rw [← Nat.pow_add,show i-52+min i 52 = i by omega]
  rw [h, Rat.natCast_mul, Rat.div_def, Rat.div_def]
  rw [Rat.mul_assoc, Rat.mul_assoc, Rat.mul_comm ((2^(min i 52) : Nat) : Rat)]

theorem scale_eq (m i : Nat) :
    (lattice i * (m : Rat) * unit) * ((2^(104-min i 52) : Nat) : Rat) =
      ((m * 2^52 : Nat) : Rat) * lattice (i-52) := by
  have eq : ((2^(min i 52) : Nat) : Rat) * ((2^(104-min i 52) : Nat) : Rat) =
      ((2^104 : Nat) : Rat) := by
    rw [← Rat.natCast_mul, ← Nat.pow_add, show min i 52 + (104-min i 52) = 104 by omega]
  rw [lattice_mul i, Rat.natCast_mul]
  calc
    _ = lattice (i-52) * (m : Rat) * (unit *
      (((2^(min i 52) : Nat) : Rat) * ((2^(104-min i 52) : Nat) : Rat))) := by grind
    _ = _ := by
      rw [eq, show unit * ((2^104 : Nat) : Rat) = ((2^52 : Nat) : Rat) by decide +kernel]
      grind

theorem grid_comparison (m i b : Nat) :
    OnGrid (lattice i * (m : Rat) * unit) (lattice (i-52) * (delta m i : Rat))
      (lattice (i-52) * (b : Rat)) := by
  refine ⟨m*2^52,104-min i 52,lattice (i-52),scale_eq m i,Rat.mul_comm _ _,?_⟩
  have pos := lattice_pos (i-52)
  rw [show magnitude (lattice (i-52)) = lattice (i-52) by unfold magnitude; grind]
  by_cases same : b = delta m i
  · exact .inl (by rw [same])
  right
  by_cases big : delta m i + 1 ≤ b
  · have h := Rat.mul_le_mul_of_nonneg_left (Rat.natCast_le_natCast.mpr big) (Rat.le_of_lt pos)
    rw [Rat.natCast_add, show ((1 : Nat) : Rat) = 1 by rfl, Rat.mul_add, Rat.mul_one] at h
    exact .inl h
  · have h := Rat.mul_le_mul_of_nonneg_left
      (Rat.natCast_le_natCast.mpr (show b + 1 ≤ delta m i by omega)) (Rat.le_of_lt pos)
    rw [Rat.natCast_add, show ((1 : Nat) : Rat) = 1 by rfl, Rat.mul_add, Rat.mul_one] at h
    exact .inr (by grind)

/-- For every finite binary64 input, the actual widening product is finite
    and nearest to its exact value against both candidates used by Trace. -/
theorem epsilon_product (z : F) (r : Rat) (hz : toRat z = some r) :
    ∃ d ∈ toRat (z.abs * eps),
      Near (magnitude r * unit) d 0 ∧ Near (magnitude r * unit) d (gap z) := by
  have hf : z.isFinite := by
    unfold toRat guard at hz
    split at hz
    · assumption
    · contradiction
  rcases unpack_parts z hf with ⟨s, hs⟩ | ⟨s,m,i,v,hs⟩
  · have ab : z.abs = zero := by
      unfold Float.Model.abs
      rw [hs]
      rfl
    rw [unpack_decode z hf, ab] at hz
    have h0 : r = 0 := by
      have h := Option.some.inj hz
      split at h <;> rw [← h] <;> decide +kernel
    unfold gap
    rw [ab,h0]
    decide +kernel
  · have ab : z.abs = posValue m i v := by
      unfold Float.Model.abs
      rw [hs]
      rfl
    obtain ⟨mag,spacing⟩ := abs_rat z r hf hz v ab
    rw [ab, product_decode v, mag, spacing]
    refine ⟨_,rfl,?_,?_⟩
    · have h := grid_comparison m i 0
      rw [show ((0:Nat) : Rat) = 0 by rfl, Rat.mul_zero] at h
      exact grid_near h
    · have h := grid_comparison m i (2^(min i 52))
      rw [← lattice_mul i] at h
      exact grid_near h

/-- Whenever the exact relative product is at least the least normal
    number (biased exponent of the input at least 53), the product is exact. -/
theorem epsilon_exact (z : F) (r : Rat) (hz : toRat z = some r)
    (h : 53 * 2^52 ≤ z.abs.toBits.toNat) :
    toRat (z.abs * eps) = some (magnitude r * unit) := by
  have hf : z.isFinite := by
    unfold toRat guard at hz
    split at hz
    · assumption
    · contradiction
  rcases unpack_parts z hf with ⟨s, hs⟩ | ⟨s,m,i,v,hs⟩
  · have ab : z.abs = zero := by
      unfold Float.Model.abs
      rw [hs]
      rfl
    rw [ab, show zero.toBits.toNat = 0 by rfl] at h
    omega
  · have ab : z.abs = posValue m i v := by
      unfold Float.Model.abs
      rw [hs]
      rfl
    rw [ab, pos_nat] at h
    have enough : 52 ≤ i := by have := v.2.1; omega
    have mag := (abs_rat z r hf hz v ab).1
    rw [ab, product_decode v, mag, delta_exact m i enough, lattice_mul i, Nat.min_eq_right enough]
    have half : ((2^52 : Nat) : Rat) * unit = 1 := by decide +kernel
    congr 1
    calc
      _ = lattice (i-52) * (m : Rat) * (((2^52 : Nat) : Rat) * unit) := by rw [half, Rat.mul_one]
      _ = _ := by grind

theorem epsilon_bound (z : F) (r : Rat) (hz : toRat z = some r) :
    ∃ d ∈ toRat (z.abs * eps), 0 ≤ d ∧ (gap z = least ∨ gap z ≤ d) := by
  obtain ⟨d,hd,a,b⟩ := epsilon_product z r hz
  have hs := decoded_spacing z r hz
  refine ⟨d, hd, nearLower a (Rat.mul_nonneg hs.2.1 (Rat.le_of_lt unit_positive)), ?_⟩
  rcases relative hs with eq | le
  · exact .inl eq
  · exact .inr (nearLower b le)

/-- The two remaining additions for a given orientation. Both signs use
    the same relative product. An absent result means outward overflow. -/
def Additions (r q d : Rat) (shift result : Option Rat) :=
  ∀ u ∈ result, ∃ v ∈ shift, Near (r+d) v r ∧ Near (r+d) v (r+q) ∧ Near (v+least) u (r+q)

instance (r q d : Rat) (shift result : Option Rat) :
    Decidable (Additions r q d shift result) := by
  unfold Additions
  infer_instance

theorem steps_of_additions (z : F) (r : Rat) (hz : toRat z = some r)
    (hs : lower z < inf ∧ -inf < upper z)
    (hu : ∀ d ∈ toRat (z.abs * eps),
      Additions r (gap z) d (toRat (z + z.abs * eps)) (toRat (upper z)))
    (hl : ∀ d ∈ toRat (z.abs * eps), Additions (-r) (gap z) d
      ((toRat (z - z.abs * eps)).map Neg.neg) ((toRat (lower z)).map Neg.neg)) :
    Steps z r := by
  obtain ⟨d,hd,a,b⟩ := epsilon_product z r hz
  exact ⟨decoded_spacing z r hz, hs, d, hd, ⟨a,b,hu d hd⟩, ⟨a,b,hl d hd⟩⟩

/-- Drop spacing and multiplication tests from the finite widening check. -/
def Widening (z : F) (r : Rat) : Prop :=
  (lower z < inf ∧ -inf < upper z) ∧
    ∀ d ∈ toRat (z.abs * eps),
      Additions r (gap z) d (toRat (z + z.abs * eps)) (toRat (upper z)) ∧
      Additions (-r) (gap z) d ((toRat (z - z.abs * eps)).map Neg.neg)
        ((toRat (lower z)).map Neg.neg)

instance (z : F) (r : Rat) : Decidable (Widening z r) := by
  unfold Widening
  infer_instance

theorem steps_iff (z : F) (r : Rat) (hz : toRat z = some r) :
    Steps z r ↔ Widening z r := by
  constructor
  · rintro ⟨_,side,d,hd,hu,hl⟩
    refine ⟨side,?_⟩
    intro e he
    have eq : e = d := Option.some.inj ((Option.mem_def.mp he).symm.trans (Option.mem_def.mp hd))
    subst e
    exact ⟨hu.2.2,hl.2.2⟩
  · intro h
    exact steps_of_additions z r hz h.1 (fun d hd => (h.2 d hd).1) (fun d hd => (h.2 d hd).2)

end MathTS.Num.Interval.Rounding
