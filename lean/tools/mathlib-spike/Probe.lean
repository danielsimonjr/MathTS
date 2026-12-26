import Mathlib.Algebra.Polynomial.Basic

namespace ReaderProbe

noncomputable def twice (p : Polynomial Int) : Polynomial Int := p + p

theorem twice_def (p : Polynomial Int) : twice p = p + p := rfl

end ReaderProbe
