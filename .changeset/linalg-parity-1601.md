---
'@danielsimonjr/mathts-functions': patch
---

Fix linear-algebra parity bugs (#1601): `jordanForm` builds correct generalized-eigenvector chains for defective matrices, `funm` accepts scalar callbacks that take or return plain numbers, `matrixRank` uses NumPy's relative default tolerance, `eigsh` grows the Lanczos basis until the selected Ritz pairs meet the residual tolerance, and `solveBanded` uses partial pivoting.
