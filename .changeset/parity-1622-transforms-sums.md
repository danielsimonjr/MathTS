---
'@danielsimonjr/mathts-functions': minor
'@danielsimonjr/mathts-statistics': minor
---

Add generalised functions (`dirac`, `diracDelta`, `heavisideTheta`, `unitStep`, `ramp`, `diracComb`, `rectangularPulse`, `triangularPulse`, `unitBox`, `unitTriangle`, `heavisidePi`, `heavisideLambda`, `discreteIndicator`), exact symbolic integral transforms with their inverses (Laplace, bilateral Laplace, Fourier, cosine, sine, Hilbert, Mellin, Hankel, Radon, Z, and generating functions), Fourier series coefficients, symbolic and numeric sums and products (`symsum`, `symprod`, `NSum`, `NProduct`, `TruncateSum`, `SumConvergence`, `AsymptoticSum`, `AsymptoticProduct`), recurrences (`DifferenceDelta`, `DifferenceQuotient`, `LinearRecurrence`, `FindLinearRecurrence`, `FindGeneratingFunction`, `DifferenceRootReduce`, `RSolveValue`), `icwt`, and `cumulantGeneratingFunction` (#1622). `laplace`, `inverseLaplace`, `inverseLaplaceTransform`, `zTransform`, `symbolicSum`, `symbolicProd` and `asymptotic` use the same exact rules when their own do not apply. `polygamma` accepts a complex argument.
