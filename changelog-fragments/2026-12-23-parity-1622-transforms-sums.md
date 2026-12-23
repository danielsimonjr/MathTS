### Added

- **FN-CAS-5 generalised functions, integral transforms, symbolic sums and recurrences (#1622):** all 72 rows, pinned by checked-in SymPy, mpmath and NumPy reference files.
  - **Steps, pulses and impulses** for numbers, arrays, matrices and expressions: `dirac`, `diracDelta`, `heavisideTheta`, `unitStep`, `ramp`, `diracComb`, `rectangularPulse`, `triangularPulse`, `unitBox`, `unitTriangle`, `heavisidePi`, `heavisideLambda` and `discreteIndicator`. The transforms read and write them.
  - **Transforms as text to text:** `LaplaceTransform`, `InverseLaplaceTransform`, `ilaplace`, `BilateralLaplaceTransform`, `InverseBilateralLaplaceTransform`, `FourierTransform` and `InverseFourierTransform` (with the Wolfram `FourierParameters`), `symbolicFourier` and `ifourier` (the MATLAB convention; `fourier` keeps its numeric meaning), `FourierCosTransform`, `FourierSinTransform`, `InverseFourierCosTransform`, `InverseFourierSinTransform`, `htrans`, `ihtrans`, `InverseHilbertTransform`, `MellinTransform`, `InverseMellinTransform`, `MellinConvolve`, `HankelTransform`, `InverseHankelTransform`, `RadonTransform`, `InverseRadonTransform`, `UnilateralConvolve`, `ZTransform`, `ztrans`, `InverseZTransform`, `iztrans`, `GeneratingFunction`, `ExponentialGeneratingFunction` and `FourierSequenceTransform`. An input outside the rules throws `NoClosedFormError`.
  - **Fourier series:** `FourierCosCoefficient`, `FourierSinCoefficient`, `FourierCosSeries`, `FourierSinSeries` and `FourierTrigSeries`.
  - **Sums and products:** `symsum` and `symprod` with symbolic, infinite or no bounds, `TruncateSum`, `NSum` and `NProduct` with series acceleration, `SumConvergence`, `AsymptoticSum` and `AsymptoticProduct`.
  - **Recurrences:** `DifferenceDelta`, `DifferenceQuotient`, `LinearRecurrence`, `FindLinearRecurrence`, `FindGeneratingFunction`, `DifferenceRootReduce` and `RSolveValue`.
  - `icwt` is the least-squares inverse of `cwt`. `cumulantGeneratingFunction` and the `cgf` method of a distribution stay finite where the moment generating function overflows. `polygamma` accepts a complex argument.

### Changed

- `laplace`, `inverseLaplace`, `inverseLaplaceTransform`, `zTransform`, `symbolicSum` and `symbolicProd` use the exact rules of the new engines before they give up, so inputs such as `t*sin(t)`, `exp(-s)/s^2`, `1/(s^2+1)^2` and `n^2` now have a closed form. `inverseLaplaceTransform` prints 14 digits instead of 6 (#1622).

### Fixed

- `asymptotic` returns the exact leading term of an algebraic expression: the coefficient of `x^2 + x` is 1, not 1.0001 (#1622).
