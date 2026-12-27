# eigSym3

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-geometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-geometry)

**Source:** [`geometry/src/transforms/sym3.ts`](https://github.com/danielsimonjr/MathTS/blob/main/geometry/src/transforms/sym3.ts)

**Surfaces:** functions export

**Usage**

```ts
eigSym3(values: KernelOutput, vectors: KernelOutput, m: KernelInput, valuesOff?: number, vectorsOff?: number, mOff?: number): void
```

**See Also:** [`parallelAxis`](parallelAxis.md) · [`rotateTensor`](../q-t/rotateTensor.md)
<!-- END GENERATED -->

Jacobi eigen-decomposition of a symmetric 3x3 column-major matrix, in place.

## Details

- Writes the 3 eigenvalues (ascending) at `valuesOff` and the orthonormal eigenvectors as the right-handed rotation columns `V` at `vectorsOff`; `m = V·diag(values)·Vᵀ`.
- The kernel reads the upper triangle of `m` only (cells `0, 3, 6, 4, 7, 8` in the array).
- Every input is read before any write, so `values` and `vectors` may each be the same array as `m` — but they must not overlap each other.
- No allocation and no throw: a non-finite input writes NaN to all 12 output cells.
- A repeated eigenvalue selects an arbitrary orthonormal basis of its eigenspace; the sign of each eigenvector column is not specified.

## Examples

### Basic Examples

```ts
const vals = [0, 0, 0];
const vecs = [0, 0, 0, 0, 0, 0, 0, 0, 0];
eigSym3(vals, vecs, [2, 0, 0, 0, 3, 0, 0, 0, 4]);
vals; // => [2, 3, 4]
```

### Scope

```ts
const vals = [0, 0, 0];
const vecs = [0, 0, 0, 0, 0, 0, 0, 0, 0];
eigSym3(vals, vecs, [2, 1, 0, 1, 2, 0, 0, 0, 1]);
vals; // => [1, 1, 3]
```

The `1` block yields the repeated eigenvalue `1` plus `3`.

## See Also

[`rotateTensor`](../q-t/rotateTensor.md) and [`parallelAxis`](parallelAxis.md) consume the eigenform for inertia-tensor work; the general (unsymmetric) decomposition is [`eigs`](../../../functions/factories/d-h/eigs.md) in the matrix package.
