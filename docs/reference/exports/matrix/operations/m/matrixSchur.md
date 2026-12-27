# matrixSchur

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/eigen/schur.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/eigen/schur.ts)

**Surfaces:** package root

**Usage**

```ts
matrixSchur(A: DecompositionMatrixInput, opts?: 'real' | (SchurOptions & { output?: 'real'; })): SchurResult
matrixSchur(A: DecompositionMatrixInput, opts: 'complex' | (SchurOptions & { output: 'complex'; })): ComplexSchurResult
matrixSchur(A: DecompositionMatrixInput, opts?: SchurOptions | 'real' | 'complex'): SchurResult | ComplexSchurResult
```

<!-- END GENERATED -->

Real (default) or complex Schur decomposition `A = Q · T · Qᵀ`.

## Details

- The real form returns `{ Q, T }`: `Q` orthogonal, `T` quasi-upper-triangular with 1×1 blocks for real eigenvalues and 2×2 blocks for complex-conjugate pairs.
- `matrixSchur(A, 'complex')` returns `{ Q, QIm, T, TIm }`: `A = (Q + i QIm) (T + i TIm) (Q + i QIm)ᴴ` with `T` upper-triangular.
- The algorithm is Householder reduction to Hessenberg form followed by Francis double-shift implicit QR (Golub & Van Loan §7.5); `maxIterations` defaults to 1000 and `tolerance` to 1e-12.
- A non-square input throws; `output` must be `'real'` or `'complex'`.

## Examples

### Basic Examples

```ts
const s = matrixSchur(
  parallelMatrix([
    [2, 0],
    [0, 3],
  ])
);
s.T.toArray(); // => [[2, 0], [0, 3]]
s.Q.toArray(); // => [[1, 0], [0, 1]]
(() => {
  const cs = matrixSchur(
    parallelMatrix([
      [2, 0],
      [0, 3],
    ]),
    'complex'
  );
  return Object.keys(cs).join(',');
})(); // => 'Q,QIm,T,TIm'
```

## See Also

[`eig`](../e/eig.md), [`mpower`](mpower.md), [`powerIteration`](../p-2/powerIteration.md).
