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

The Schur form `A = Q · T · Qᴴ` of a square matrix.

## Details

- `matrixSchur(A)` returns the real Schur form `{ Q, T }`: `T` is quasi-upper-triangular, its diagonal blocks square to 1×1 real eigenvalues and 2×2 complex-conjugate pairs, and `Q` is orthogonal.
- `matrixSchur(A, 'complex')` returns `{ Q, QIm, T, TIm }`: the complex Schur form, where `T` is strictly upper-triangular, the eigenvalues sit on its diagonal, and each factor carries a real part and an imaginary part. `Q` is unitary.
- The Francis double-shift QR iteration (Householder reduction to Hessenberg form) drives both forms. A `0 × 0` input returns zero factors.
- `A` may be a `DenseMatrix`, a `SparseMatrix`, a nested array, a square `Float64Array` or a `{ data, rows, cols }` descriptor.

## Options

- `'real'` (default) or `'complex'` — select the output form; the string is the whole second argument, or a `{'complex'}` object form sets it.
- `opts.output` — the same switch as an object field.
- `opts.maxIterations` — iteration bound (default `1000`).
- `opts.tolerance` — convergence tolerance (default `1e-12`).

## Examples

### Basic Examples

```ts
const s = matrixSchur([
  [4, 2],
  [2, 3],
]);
s.Q.toArray(); // => [[0.7882054380161092, -0.6154122094026356], [0.6154122094026356, 0.7882054380161092]]
s.T.toArray(); // => [[5.561552812808831, 0], [0, 1.4384471871911697]]
const c = matrixSchur(
  [
    [0, 1],
    [-1, 0],
  ],
  'complex'
);
c.T.toArray(); // => [[0, 0], [0, 0]]
c.TIm.toArray(); // => [[1, 0], [0, -1]]
```

## See Also

[`eig`](../e/eig.md) reads the eigenvalues off the same iteration, and [`OrderedSchurDecomposition`](../n-o/OrderedSchurDecomposition.md) reorders the blocks.
