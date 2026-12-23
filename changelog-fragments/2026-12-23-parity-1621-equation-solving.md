### Added

- **Symbolic equation solving (#1621, FN-CAS-4):** `@danielsimonjr/mathts-functions` solves equations, systems and inequalities exactly.
  - **Equations:** `solve` accepts systems, inequalities and `{ exact: true }`, and `solveExact` accepts `{ radicals: true }`. New: `Roots`, `NRoots`, `NSolve`, `ToRadicals`, `RootReduce`, `isolate`, `finverse`, `poles`, `equationsToMatrix`, `symLinsolve`, `findDecoupledBlocks`.
  - **Differential equations:** `DSolve`, `NDSolve`, `ParametricNDSolve`, `AsymptoticDSolveValue`, `pdeCoefficients`, `pdeCoefficientsToDouble`, and an exact form of `odeGeneral`.
  - **Recurrences and integer programs:** `RecurrenceTable`, `solveRecurrence`, `AsymptoticRSolveValue`, `FrobeniusSolve`, `KnapsackSolve`.

### Fixed

- **functions:** a bundle that imports one name, such as `evaluate`, no longer keeps the symbolic `mldivide`/`mrdivide` code and the solvers behind it.
- **functions:** `sort` of a plain number array no longer makes two extra callback passes over the result.
