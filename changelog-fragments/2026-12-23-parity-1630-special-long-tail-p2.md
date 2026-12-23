### Added

- **Special functions, long tail part 2 (#1630):** Added scaled Bessel and Hankel functions and derivatives (`jve`, `ive`, `kve`, `i0e`, `i1e`, `k0e`, `k1e`, `hankel1e`, `hankel2e`, `jvp`, `ivp`, `kvp`, `h2vp`), zeros (`jnpZeros`, `jnynZeros`, `jnjnpZeros`, `kerZeros`, `keiZeros`, `kerpZeros`, `keipZeros`, `kelvinZeros`), the Kelvin functions `ker`, `kei`, `kerp`, `keip`, integrals of Bessel, Airy and Struve functions (`itj0y0`, `iti0k0`, `it2j0y0`, `it2i0k0`, `itairy`, `itstruve0`, `it2struve0`, `itmodstruve0`), `invBoxcox`, `invBoxcox1p`, `huber`, `kolmogorov`, `kolmogi`, the twelve inverse Jacobi functions `InverseJacobiSN` to `InverseJacobiDC`, `JacobiEpsilon`, `JacobiZN`, `JacobiZeta`, `KleinInvariantJ`, the Heun functions (`HeunB`, `HeunC`, `HeunD`, `HeunG`, `HeunT` and their `Prime` forms), the Lamé functions (`LameC`, `LameS`, `LameCPrime`, `LameSPrime`, `LameEigenvalueA`, `LameEigenvalueB`), `HypergeometricPFQRegularized`, `hyperu`, `HurwitzLerchPhi`, `Hyperfactorial`, `HarmonicPolyLog`, and the polynomial objects `hermite`, `hermitenorm`, `laguerre` and `jacobi`.

### Changed

- The Jacobi elliptic functions (`jacobiSN`, `jacobiCN`, `jacobiDN` and their nine ratios) accept every real parameter `m`; a value outside `[0, 1]` threw before. `jacobiZeta` also accepts `m < 0`.

### Fixed

- `lerchPhi(z, s, a)` for `z` below -1.05 lost its digits as `|z|` grew, up to a wrong order of magnitude near `z = -30`. It now has a relative error below 1e-14 (#1630).
- `kelvinKeip(x)` keeps full precision for a small `x`; the relative error was 3e-11 at `x = 0.001` and grew as `x` decreased.
