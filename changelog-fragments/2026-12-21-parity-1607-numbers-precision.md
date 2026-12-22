### Added

- **Numeric precision, machine-number limits, `chop`, and interval set utilities (#1607, #1605):**
  - Core & `@danielsimonjr/mathts-numbers` (re-exported in `@danielsimonjr/mathts-functions` in camelCase): IEEE-754 binary64 constants (`MACHINE_EPSILON` / `machineEpsilon`, `machinePrecision`, `maxMachineNumber`, `minMachineNumber` = `2^-1022`), `BigNumber` bounds (`maxNumber`, `minNumber`, `minPrecision`, `maxPrecision`, `maxExtraPrecision`), Wolfram-semantics `precision`, `accuracy`, `setPrecision`, `setAccuracy`, MATLAB-style `digits(n?)`, predicates `inexactNumberQ` and `realValuedNumberQ`, overflow-safe `realExponent`, exact `numeratorDenominator`, and recursive `chop`.
  - Interval set & centered interval utilities in `@danielsimonjr/mathts-functions`: `intervalUnion`, `intervalIntersection`, `intervalMemberQ`, `CenteredInterval` / `centeredInterval`, `isInterval`, `isCenteredInterval`, and `computeUncertainty` (alias of `propagateUncertainty`).
