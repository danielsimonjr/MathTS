---
'@danielsimonjr/mathts-functions': patch
---

Accept native coefficient matrices and vector right-hand sides in the four Krylov solvers, with sparse matrix-vector products and Jacobi preconditioning. The Lanczos eigensolver shares sparse multiplication, and constrained least-squares solvers accept row and column right-hand sides and bounds.
