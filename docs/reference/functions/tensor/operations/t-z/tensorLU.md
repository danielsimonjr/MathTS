# tensorLU

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/lu.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/lu.ts)

**Surfaces:** package root

**Usage**

```ts
tensorLU(t: Tensor, rowAxes: ReadonlyArray<number>, opts?: TensorLUOpts): TensorLUResult
```

<!-- END GENERATED -->

Compute the LU decomposition of a reshaped tensor.

## Details

- `tensor.tensorLU(t, rowAxes, opts?)` permutes the axes of `t` into a row group (`rowAxes`) and a column group (the rest), reshapes it to the square matrix it encodes, and returns `{ L, U, P, parity }` from LU with partial pivoting.
- `L` is unit lower-triangular of shape `[...rowDims, n]`, `U` is upper-triangular of shape `[n, ...colDims]`, `P` is the row permutation as an `Int32Array` with `P[i]` the original row moved to position `i`, and `parity` is `+1` or `-1`.
- `opts.joiningIndexName` names the joining axis label (default `'lu'`) when the input carries axis labels.
- The reshaped matrix must be square; the factorization realizes `P · A = L · U` on the permuted layout.

## Examples

### Basic Examples

```ts
const t = tensor.Tensor.fromArray([
  [4, 3],
  [6, 3],
]);
const r = tensor.tensorLU(t, [0]);
r.L.shape; // => [2, 2]
r.U.shape; // => [2, 2]
Array.from(r.P); // => [1, 0]
r.parity; // => -1
```

## See Also

[`tensorCholesky`](tensorCholesky.md) factors a symmetric positive-definite reshape, and [`tensorSolve`](tensorSolve.md) solves through the same LU path.
