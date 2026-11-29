---
'@danielsimonjr/mathts-compat': patch
'@danielsimonjr/mathts-core': minor
'@danielsimonjr/mathts-functions': minor
---

Match mathjs 15.3.0 on the trig surface (#1789). compat: BigNumber trig runs the mathjs decimal.js formulas at the precision of the operand's class, Complex trig runs the complex.js formulas (`acsc(0)` is `π/2 + ∞i`), `asin`/`acos` of a number outside `[-1, 1]` follow complex.js (`Complex(NaN, NaN)` at `±Infinity`), `atan2` with a SparseMatrix evaluates structural zeros, and BigNumber methods of a configured instance keep their guard digits. core: `Complex.atan` returns `±∞i` at the poles `±i` (was NaN), `+π/2` on the cut for a `+0` real part and for large arguments (was `−π/2`), and `π/2` at infinity (was NaN); `Complex.atanh(±1)` is `±∞` (was NaN). functions: `acoth(0)` with `predictable: true` is a NaN number instead of a Complex.
