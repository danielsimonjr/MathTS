# tensorSolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/solve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/solve.ts)

**Surfaces:** package root

**Usage**

```ts
tensorSolve(A: Tensor, b: Tensor, opts?: TensorSolveOpts): TensorSolveResult
```

<!-- END GENERATED -->

Solve a linear system whose coefficient tensor is reshaped square.

## Details

- `tensor.tensorSolve(A, b, opts?)` reshapes `A` row group first into the square matrix it encodes, reshapes `b` into the right-hand side, solves `A · x = b` with LU decomposition and partial pivoting, and returns `{ x }`.
- The row axes of `A` default to the first `ceil(rank / 2)` axes and the contracting axis of `b` to its first axis. When both tensors carry axis labels, matching index identities (ignoring prime level) pick the contracting axes instead; `opts.rowAxesA` and `opts.rowAxesB` override everything.
- `x` has the shape `[...colDimsA, ...colDimsB]`, and a singular `A` throws through the LU pivot check.

## Examples

### Basic Examples

```ts
const A = tensor.Tensor.fromArray([
  [2, 0],
  [0, 4],
]);
const b = tensor.Tensor.fromArray([2, 8]);
const r = tensor.tensorSolve(A, b);
r.x.shape; // => [2]
Array.from(r.x.data); // => [1, 2]
```

## See Also

[`tensorLU`](tensorLU.md) exposes the factors the solver uses, and [`tensorPinv`](tensorPinv.md) answers the non-square case.
