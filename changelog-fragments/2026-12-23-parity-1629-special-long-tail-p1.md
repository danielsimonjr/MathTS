### Added

- **Special-function long tail, part 1 (#1629):**
  - Zeros: `aiZeros`, `biZeros`, `AiryAiZero`, `AiryBiZero`, `berZeros`, `beiZeros`, `berpZeros`, `beipZeros`, `erfZeros`, `fresnelZeros`, `fresnelcZeros`, `fresnelsZeros`.
  - Bessel and wave functions: `h1vp`, `besselpoly`, `AngerJ`, `berp`, `beip`, `CoulombH2`, `FresnelF`, `FresnelG`.
  - Hypergeometric and zeta families: `AppellF1` to `AppellF4` with analytic continuation, `BilateralHypergeometricPFQ`, `GeneralizedPolyLog`, `DirichletBeta`, `DirichletLambda`.
  - Elliptic and modular functions: `carlsonRE`, `carlsonRG` (`elliprg`), `carlsonRK`, `carlsonRM`, `ellipkm1`, `EllipticNomeQ`, `EllipticThetaPrime`, `EllipticLog`, `EllipticExp`, `EllipticExpPrime`, `DedekindEta`, `ellipHarm`, `ellipHarm2`, `ellipNormal`.
  - Orthogonal polynomials: `chebyt`, `chebyu`, `chebyc`, `chebys`, `gegenbauer` and `genlaguerre` return a `Poly1d`; `evalChebyc`, `evalChebys`, `evalGenlaguerre`, `evalHermitenorm`, `evalShChebyt`, `evalShChebyu`, `evalShJacobi`, `evalShLegendre`, `assocLaguerre` and `assocLegendrePAll` return values.
  - Distribution inverses: `bdtrc`, `bdtri`, `bdtrik`, `bdtrin`, `betainccinv`, `btdtria`, `btdtrib`, `chdtriv`, `chndtridf`, `chndtrinc`, `chndtrix`, `fdtridfd`, `gdtrc`, `gdtria`, `gdtrib`.
  - Elementary helpers: `cosm1`, `cosdg`, `cotdg`, `exp10`, `exprel`, `boxcoxTransform`, `boxcox1p`, `factorialk`, `gammasgn`.
  - Complex analysis: `functionPoles` gives the poles of an expression with orders and residues; `contourIntegrate` integrates along circles and polygons, by residues or by quadrature.
