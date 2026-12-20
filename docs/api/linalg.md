# @danielsimonjr/mathts-linalg API Reference

Standalone linear-algebra decompositions for MathTS, re-exported as a focused package from @danielsimonjr/mathts-matrix.

linalg depends on core and matrix. It re-exports eigen, SVD, QR, LU, Cholesky, Schur, pseudoinverse, condition and matrix-function decompositions, plus DenseMatrix.

- **Package:** `@danielsimonjr/mathts-linalg` 0.3.2
- **Directory:** `linalg/`
- **Dependencies:** `mathts-core`, `mathts-matrix`
- **Entry points:** `.`, `./package.json`

## Installation

```bash
npm install @danielsimonjr/mathts-linalg
```

## Exports

31 exported names, read from the built entry of this package.

### class (1)

`DenseMatrix`

### function (30)

`cholesky`, `cond`, `condest`, `eig`, `eigWasm`, `eigvals`, `eigvalsWasm`, `lowRankApprox`, `lq`, `lstsq`, `lu`, `luSolve`, `matrixExpm`, `matrixLogm`, `matrixPinv`, `matrixSchur`, `matrixSqrtm`, `norm2`, `normFro`, `pinv`, `powerIteration`, `ql`, `qr`, `qrPivoted`, `rq`, `singularValues`, `spectralRadiusWasm`, `svd`, `svdWasm`, `transposeNestedArray`

## See also

- [linalg/README.md](../../linalg/README.md) — package README
- [API index](./README.md)
