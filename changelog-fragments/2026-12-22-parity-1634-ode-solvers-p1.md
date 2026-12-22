### Added

- **ODE, BVP, DDE, DAE, multistep, sensitivity, and dynamical-systems parity (#1634):**
  - Extended `solveODE` and added `solveIvp` (SciPy `solve_ivp` parity) with `tEval`, continuous dense output (`denseOutput: true`, `IvpSolution`, `deval`), `vectorized` RHS, graph-colored sparse Jacobians (`odeJacobian`), constant and state-dependent mass matrices (`odeMassMatrix`), `evaluationMonitor`, `odextend`, `DOP853` (`dop853`), `LSODA` (`lsoda`), variable-order Adams-Bashforth-Moulton (`ode113`, `Adams`), automatic Adams/BDF switching (`AdamsBDF`), `ode23t`/`ode23tb`, `ode78`/`ode89`, `Bulstoer`, `rkfixed`, callable `odesolve`, and `Unit`-valued `tspan`/`y0` across all stiff methods (`BDF`, `Radau`, `LSODA`, `Rosenbrock`, `RODAS`).
  - Added SciPy/MATLAB ODE objects and wrappers: `odeint` (`tfirst`, `fullOutput`, `Dfun`, `args`), `ode`, `ODEResults`, `OdeSolver`, `complexOde`, and `odeEvent`.
  - Added Lobatto IIIa collocation BVP solvers with unknown parameters and adaptive mesh refinement (`bvp4c`, `bvp5c`), `bvpinit`, `bvpxtend`, and Mathcad `bvalfit`.
  - Added state-dependent, distributed, and neutral DDE solvers (`ddesd`, `ddensd`, `odeDelay`), fully implicit DAE solvers (`decic`, `ode15i`), and forward parameter sensitivity analysis (`odeSensitivity`).
  - Added discrete dynamical-systems and complex quadratic iteration helpers (`dFixedPoints`, `dStabilityConditions`, `fixedPointList`, `juliaSetIterationCount`, `juliaSetBoettcher`, `juliaSetPoints`, `mandelbrotSetMemberQ`, `mandelbrotSetIterationCount`, `mandelbrotSetDistance`, `mandelbrotSetBoettcher`).

### Changed

- **`solveODE` option validation (#1634):** unknown keys in `ODEOptions` now throw a `TypeError` naming the unrecognized key instead of being silently ignored.
