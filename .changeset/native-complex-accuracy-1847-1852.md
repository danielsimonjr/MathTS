---
'@danielsimonjr/mathts-core': minor
'@danielsimonjr/mathts-functions': patch
---

core: the native `Complex` elementary functions are numerically sound (#1847, #1852). `asin`, `acos`, `asinh`, `acosh` follow Hull, Fairgrieve and Tang (1997) and `atan`, `atanh` Kahan (1987), both in the FreeBSD `catrig.c` form; they are finite and within 3 ulps from 1e-308 to 1e308. `divide` is correctly rounded (error-free products, with Baudin and Smith's robust method at the ends of the exponent range), `inverse` uses Smith's method, `sqrt` and `log` are accurate at the ends of the range and near the unit circle, and `exp`, `sin`, `cos`, `sinh`, `cosh` and their reciprocals no longer overflow in an intermediate. New methods `acsch`, `asech`, `acoth`; new `/internal` exports `complexDivideParts`, `complexInverseParts`.

Behaviour change: results change in the last bits for most inputs of these methods (they are now closer to the exact value), and a Complex argument on a branch cut now takes the side of the sign of its zero part (C99 Annex G): `new Complex(2, 0).asin()` is `π/2 + 1.317i` (before `π/2 − 1.317i`) and `new Complex(2, 0).atanh()` is `0.549 + iπ/2` (before `− iπ/2`). Number arguments of the `functions` wrappers keep their previous branch (`asin(2)` is still `π/2 − 1.317i`). functions: its hand-written complex divisions use the core kernel, and the Complex paths of `acsc`, `asec`, `asech`, `acoth` stay finite where 1/x overflows.
