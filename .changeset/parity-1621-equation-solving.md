---
'@danielsimonjr/mathts-functions': minor
---

Implement parity issue #1621 (FN-CAS-4), symbolic equation solving:

- `solve` accepts systems, inequalities and `{ exact: true }`; `solveExact` accepts `{ radicals: true }`. Defaults do not change.
- Add `Roots`, `NRoots`, `NSolve`, `ToRadicals`, `RootReduce`, `isolate`, `finverse`, `poles`, `equationsToMatrix`, `symLinsolve` and `findDecoupledBlocks`.
- Add `DSolve`, `NDSolve`, `ParametricNDSolve`, `AsymptoticDSolveValue`, `pdeCoefficients` and `pdeCoefficientsToDouble`. `odeGeneral` solves an equation exactly when no numbers follow the names.
- Add `RecurrenceTable`, `solveRecurrence`, `AsymptoticRSolveValue`, `FrobeniusSolve` and `KnapsackSolve`.
