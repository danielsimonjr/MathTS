---
'@danielsimonjr/mathts-functions': minor
---

Solving a system with a matrix-package SparseMatrix coefficient now returns a matrix-package DenseMatrix for numeric solution columns with Array or matrix-package right-hand sides. Use rows, cols and toArray() to inspect the solution. A boxed right-hand side or a solution with exact or complex entries retains boxed storage.
