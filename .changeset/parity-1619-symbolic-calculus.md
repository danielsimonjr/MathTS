---
'@danielsimonjr/mathts-functions': minor
---

Implement parity issue #1619 (symbolic integration and differentiation breadth, 48 rows):

- `symbolicIntegral` and `integrate` take exact bounds, free parameters, and integrands with `erf`, `fresnelS`, `sinIntegral`, `expIntegralEi`, `logIntegral` and `polylog` antiderivatives. Every antiderivative is differentiated and compared before it is returned.
- Differential equations: `DSolveValue`, `NDSolveValue`, `DEigensystem`, `DEigenvalues`, `NDEigensystem`, `NDEigenvalues`, `GreenFunction`, `DSolveChangeVariables`, `DifferentialRootReduce`.
- Vector calculus: symbolic `jacobian`, `hessian`, `divergence`, `curl` and `laplacian`, and `potential`, `vectorPotential`, `ArcCurvature`, `Normalize`, `TransformedField`, `LineIntegrate`, `SurfaceIntegrate`, `NLineIntegrate`, `NSurfaceIntegrate`, `Area`, `Volume`.
- Asymptotics: `MaxLimit`, `MinLimit`, `AsymptoticIntegrate`, `AsymptoticExpectation`, `AsymptoticProbability`, `DiscreteAsymptotic` and the six order relations (`AsymptoticLess`, `AsymptoticEqual`, ...).
- `changeIntegrationVariable`, `integrateByParts`, `IntegrateChangeVariables`, `Dt`, `functionalDerivative`, `FunctionDomain`, `FunctionRange`, `vpaintegral`, `vpasum`, `symCumsum`, `symCumprod`.
