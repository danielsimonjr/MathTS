### Added

- **Special functions, long tail part 4 (#1632):** `@danielsimonjr/mathts-functions` has 67 new functions, pinned to SciPy 1.18.1 and mpmath 1.3.0 reference values:
  - **Weierstrass and theta functions:** `WeierstrassPPrime`, `WeierstrassZeta`, `WeierstrassSigma`, `WeierstrassHalfPeriods` (and `W1`, `W2`, `W3`), `WeierstrassE1`/`E2`/`E3`, `WeierstrassEta1`/`2`/`3`, `WeierstrassInvariants` (and `G2`, `G3`), for real and complex invariants, and `SiegelTheta` for any genus, with characteristics.
  - **Bessel family:** `ScorerGi`, `ScorerHi` and their derivatives, `WeberE`, `SphericalHankelH1`, `SphericalHankelH2`, `yvp`, `y0Zeros`, `y1Zeros`, `y1pZeros` (real and complex), `ynZeros`, `ynpZeros` and `wrightBessel`.
  - **Spheroidal functions in the Wolfram convention:** `SpheroidalPS`, `SpheroidalQS`, `SpheroidalS1`, `SpheroidalS2`, their derivatives, `SpheroidalRadialFactor` and `SpheroidalJoiningFactor`, for integer `n` and `m`.
  - **Spherical harmonics and rotations:** `sphLegendreP`, `sphLegendrePAll`, `sphHarmYAll` (with first and second derivatives) and `WignerD`.
  - **Quadrature and polynomials:** `rootsChebys`, `rootsGegenbauer`, `rootsGenlaguerre`, `rootsHermitenorm`, `rootsShChebyt`, `rootsShChebyu`, `rootsShJacobi`, `rootsShLegendre`, `shChebyt`, `shChebyu`, `shJacobi`, `shLegendre` and `ZernikeR`.
  - **Scalars and distributions:** `sindg`, `tandg`, `softplus`, `voigtProfile`, `zetac`, `smirnov`, `smirnovi`, `stdtridf` and `tklmbda`.
