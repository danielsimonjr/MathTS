# tensorPinv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/pinv.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/pinv.ts)

**Surfaces:** package root

**Usage**

```ts
tensorPinv(t: Tensor, rowAxes: ReadonlyArray<number | Index>, opts?: TensorPinvOpts): Tensor
```

<!-- END GENERATED -->

Compute the Moore-Penrose pseudoinverse of a reshaped tensor.

## Details

- `tensor.tensorPinv(t, rowAxes, opts?)` reshapes `t` row group first, computes the SVD, and returns `V · diag(S⁺) · Uᵀ` reshaped back: row and column dimensions swap in the result shape.
- A singular value below `opts.rcond · max(S)` counts as zero; the default threshold is `1e-10`.
- `rowAxes` also accepts `Index` objects that match the tensor axis labels; the output keeps the col-axis labels as leading and the row-axis labels as trailing when the input is labelled.

## Examples

### Basic Examples

```ts
const t = tensor.Tensor.fromArray([
  [1, 0],
  [0, 1],
  [0, 0],
]);
const r = tensor.tensorPinv(t, [0]);
r.shape; // => [2, 3]
Array.from(r.data); // => [1, 0, 0, 0, 1, 0]
```

## See Also

[`tensorSvd`](tensorSvd.md) exposes the same spectrum, and [`tensorSolve`](tensorSolve.md) solves a square system exactly.
