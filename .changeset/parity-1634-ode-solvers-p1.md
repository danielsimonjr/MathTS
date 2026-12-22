---
'@danielsimonjr/mathts-functions': minor
---

Add ODE, multistep, collocation BVP, advanced DDE, implicit DAE, sensitivity, and dynamical-systems solvers (#1634):

- `solveIvp` / `solveODE` parity with SciPy `solve_ivp`: `tEval`, continuous dense output (`denseOutput: true`, `IvpSolution`, `deval`), `vectorized` RHS, sparse Curtis-Powell-Reid Jacobians (`odeJacobian`), mass matrices (`odeMassMatrix`), `evaluationMonitor`, `odextend`, `DOP853` (`dop853`), `LSODA` (`lsoda`), `Adams` (`ode113`), `AdamsBDF`, `ode23t` (`TR`), `ode23tb` (`TRBDF2`), `ode78`, `ode89`, `Bulstoer`, `rkfixed`, callable `odesolve` with `Unit` support across all stiff and explicit methods (including `solveODE` `Unit` `tspan` for `BDF`, `Radau`, `LSODA`, `Rosenbrock`, `RODAS`), and strict unknown-option rejection (`TypeError`).
- High-level ODE wrappers and objects: `odeint` (`tfirst`, `fullOutput`, `Dfun`, `args`), `ode` (MATLAB auto-stiff and SciPy stateful interfaces), `ODEResults`, `OdeSolver`, `complexOde`, `odeEvent`.
- Collocation BVP solvers (`bvp4c`, `bvp5c` with unknown parameters and adaptive mesh refinement), `bvpinit`, `bvpxtend`, and Mathcad `bvalfit`.
- State-dependent, distributed, and neutral DDEs (`ddesd`, `ddensd`, `odeDelay`), fully implicit DAEs (`decic`, `ode15i`), and forward parameter sensitivity (`odeSensitivity`).
- Discrete dynamical-systems and complex iteration helpers (`dFixedPoints`, `dStabilityConditions`, `fixedPointList`, `juliaSetIterationCount`, `juliaSetBoettcher`, `juliaSetPoints`, `mandelbrotSetMemberQ`, `mandelbrotSetIterationCount`, `mandelbrotSetDistance`, `mandelbrotSetBoettcher`).
