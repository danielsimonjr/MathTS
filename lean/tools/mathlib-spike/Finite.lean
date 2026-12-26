import Mathlib.Algebra.BigOperators.Group.Finset.Basic
import Mathlib.Data.Fintype.Basic
import Mathlib.Data.Finset.Range
import Mathlib.Data.Matrix.Mul
import Mathlib.Algebra.Polynomial.Laurent

namespace ReaderProbe

-- Closed numeric examples use the actual library operations.
def finiteRows : List Nat :=
  let r := Finset.range 5
  [r.card, (Finset.univ : Finset (Fin 3)).card, (Finset.range 0).card,
   (r.filter (fun n => n < 3)).card, r.sum (fun n => n * n),
   r.prod (fun n => n + 1), (Finset.range 0).prod (fun n => n)]

def dot : Int :=
  let a : Matrix (Fin 1) (Fin 2) Int := fun _ j => if j.val = 0 then 9007199254740993 else -1
  let b : Matrix (Fin 2) (Fin 1) Int := fun i _ => if i.val = 0 then 2 else 3
  (a * b) 0 0

-- T is noncomputable. Check the coefficient law rather than running it.
theorem monomial (m n : Int) :
    (LaurentPolynomial.T n : LaurentPolynomial Int).coeff m = if m = n then 1 else 0 :=
  LaurentPolynomial.T_apply m n

end ReaderProbe

def main : IO Unit := do
  IO.println (String.intercalate "," (ReaderProbe.finiteRows.map toString ++ [toString ReaderProbe.dot]))
