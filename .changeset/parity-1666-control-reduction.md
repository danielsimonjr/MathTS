---
'@danielsimonjr/mathts-functions': minor
---

Add control-system estimation, reduction and discretization functions (#1666): model conversion (`c2d`, `d2c`, `d2d`, `dss`, `frd`, `delayss`, `pid` family, `pidtune`), realizations and reduction (`balreal`, `balred`, `minreal`, `modred`, `canon`, `bdschur`, `stabsep`), Gramians, Riccati solvers with cross and descriptor terms, Kalman and LQG design, `nyquist`, `nichols`, `sigma`, peak gain and passivity, and the symbolic `affineStateSpaceModel` and `asymptoticOutputTracker`.

Include transport delays in the control functions: margins, frequency and time responses, interconnections and `toDiscrete` ignored or misread them. `margin` and `allmargin` also report the phase crossover at zero frequency.
