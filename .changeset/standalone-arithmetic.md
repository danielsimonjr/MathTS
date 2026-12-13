---
'@danielsimonjr/mathts-arithmetic': patch
'@danielsimonjr/mathts-core': patch
'@danielsimonjr/mathts-functions': patch
'@danielsimonjr/mathts-matrix': patch
---

Move typed arithmetic and its factories into the standalone package. Re-export the same operations from functions and share matrix solvers through the internal matrix entry. Keep statistics and relational factories in functions (#2757).
