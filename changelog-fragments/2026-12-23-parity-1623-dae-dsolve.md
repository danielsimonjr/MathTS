### Added

- **`dsolve` (#1623):** the MATLAB form of `DSolve`. It reads the function and the variable from the equations, accepts `Dy` and `diff(y(t), t)`, and gives constant, implicit and series solutions.
- **Differential-algebraic systems (#1623):** `isLowIndexDAE`, `reduceDAEIndex`, `reduceDAEToODE`, `reduceDifferentialOrder`, `reduceRedundancies`, `massMatrixForm`, and `daeIncidenceMatrix` for MATLAB `incidenceMatrix` (`incidenceMatrix` stays the function for graphs).
- **Equations as callbacks (#1623):** `odeFunction` and `odeToVectorField` turn equations into the callback of `solveODE`; `daeFunction` makes the residuals for `ode15i`.
- **`ParametricNDSolveValue` (#1623):** numerical solutions as a function of parameters, with a `sweep` over a list of values.

### Fixed

- **`DSolve` (#1623):** it returned a solution on the wrong branch of a root, ignored all conditions after the first on an implicit solution, and refused conditions that a constant solution meets, such as `y' = y^2, y(0) = 0`.
- **`DSolve` (#1623):** it solves Clairaut's equation, more second-order equations without the variable, such as `y'' = 1/y^3`, and triangular systems with variable coefficients.
- **Exact systems of equations (#1623):** a product that must be zero gives the solutions of each factor, and a root at a pole of another equation no longer throws "division by zero".
