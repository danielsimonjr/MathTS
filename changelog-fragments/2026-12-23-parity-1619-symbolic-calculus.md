### Added

- **Symbolic integration and differentiation breadth (#1619):** 48 rows in `@danielsimonjr/mathts-functions`.
  - `symbolicIntegral` and `integrate` take exact bounds and free parameters, and integrate through substitutions, radicals, parts and special functions. `tan(x)`, `sin(x^2)`, `a/x` and `x*log(x, 2)`, which gave an `integral(...)` marker before, now have closed forms.
  - `DSolveValue`, `NDSolveValue`, `DEigensystem`, `DEigenvalues`, `NDEigensystem`, `NDEigenvalues`, `GreenFunction`, `DSolveChangeVariables` and `DifferentialRootReduce`.
  - Symbolic `jacobian`, `hessian`, `divergence`, `curl` and `laplacian` when no point is given, and `potential`, `vectorPotential`, `ArcCurvature`, `Normalize`, `TransformedField`, `LineIntegrate`, `SurfaceIntegrate`, `NLineIntegrate`, `NSurfaceIntegrate`, `Area` and `Volume`.
  - `MaxLimit`, `MinLimit`, `AsymptoticIntegrate`, `AsymptoticExpectation`, `AsymptoticProbability`, `DiscreteAsymptotic` and the six order relations.
  - `changeIntegrationVariable`, `integrateByParts`, `IntegrateChangeVariables`, `Dt`, `functionalDerivative`, `FunctionDomain`, `FunctionRange`, `vpaintegral`, `vpasum`, `symCumsum` and `symCumprod`.
