# tensorKron

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/kron.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/kron.ts)

**Surfaces:** package root

**Usage**

```ts
tensorKron(a: Tensor, b: Tensor, opts?: TensorKronOpts): Tensor
```

<!-- END GENERATED -->

Compute the Kronecker product of two tensors.

## Details

- `tensor.tensorKron(a, b, opts?)` returns the Kronecker product: each output axis `k` has length `a.shape[k] · b.shape[k]` after the smaller rank pads with leading size-1 axes, so a matrix pair gives the classical `kron` block structure.
- `opts.separator` names the joined axis-label pairs in the output labels (default `'_X_'`); the labels are dropped when only one input carries them.
- The result is a `float64` tensor whose element counts grow to the product of the element counts.

## Examples

### Basic Examples

```ts
const a = tensor.Tensor.fromArray([
  [1, 2],
  [3, 4],
]);
const e = tensor.Tensor.fromArray([
  [1, 0],
  [0, 1],
]);
Array.from(tensor.tensorKron(a, e).data); // => [1, 0, 2, 0, 0, 1, 0, 2, 3, 0, 4, 0, 0, 3, 0, 4]
const r = tensor.tensorKron(tensor.Tensor.fromArray([1, 2]), tensor.Tensor.fromArray([[10, 20]]));
r.shape; // => [1, 4]
r.dtype; // => "float64"
```

## See Also

[`tensorProduct`](tensorProduct.md) builds this symbolically, and [`einsum`](../a-s/einsum.md) contracts instead of multiplying out.
