---
'@danielsimonjr/mathts-functions': patch
'@danielsimonjr/mathts-core': patch
---

Fix special-function bugs (#1596): `fresnelC`/`fresnelS` and `sinIntegral`/`cosIntegral` use contour tail integrals for large arguments instead of cancelling power series; `gamma` stays finite up to 171.624 and overflows only past the true double-precision limit; incomplete elliptic integrals `F`, `E` and `Pi` reduce amplitudes outside [-pi/2, pi/2], and the Carlson forms iterate to full double precision; `hyp2f1` uses the Pfaff and z -> 1 - z transformations near and beyond |z| = 0.5; `airyAi`/`airyBi` evaluate the power series in double-double precision for |x| <= 10, and `erfcx` uses a continued fraction in its tail.
