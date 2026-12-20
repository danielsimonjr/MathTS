---
'@danielsimonjr/mathts-functions': patch
'@danielsimonjr/mathts-geometry': patch
'@danielsimonjr/mathts-matrix': patch
'@danielsimonjr/mathts-arithmetic': patch
---

Units fed to numeric routines (linearInterp, cubicSpline, romberg, quad, nintegrate, findRoot, curvefit, norm) now work with Unit inputs and return quantities with the right units, and log of a dimensioned Unit throws a clear DimensionError (#1603).
