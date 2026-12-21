### Fixed

- **Special functions (#1596):**
  - `fresnelC` and `fresnelS` integrate the tail on a deformed contour for |x| > 2.5, so `fresnelS(10)`, `fresnelC(5)` and `fresnelS(5)` match mpmath instead of diverging or losing digits to cancellation.
  - `sinIntegral` and `cosIntegral` use the contour tail for |x| > 8, fixing `sinIntegral(60)`, `sinIntegral(100)` and `cosIntegral(30)`; both return their limits at +/-Infinity.
  - `gamma` is finite up to 171.624 (for example `gamma(171.5)` and `gamma(171.6)`) and returns Infinity only beyond the double-precision overflow point, by splitting the Stirling power.
  - `ellipticF`, `ellipticEIncomplete` and the incomplete `Pi` reduce amplitudes outside [-pi/2, pi/2] by quasi-periodicity, so `ellipticF(3, 0.5)` is about 3.5663. The Carlson RC/RF/RD/RJ forms iterate to 1e-16, which brings `carlsonRD`, `carlsonRJ` and `ellipticEIncomplete` to full double precision. The JavaScript and AssemblyScript kernels match.
  - `hyp2f1` applies the Pfaff transformation for z < -0.5 and the z -> 1 - z connection formulas (including the logarithmic case) for z > 0.5, so `hyp2f1(1.5, 2.5, 4, 0.99)` is about 14.5204.
  - `airyAi` and `airyBi` sum the power series in double-double precision for |x| <= 10, removing the cancellation error near x = 5, and `erfcx` evaluates its asymptotic tail as a continued fraction.
