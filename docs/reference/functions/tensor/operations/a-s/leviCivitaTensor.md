# leviCivitaTensor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/symmetry/tensor-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/symmetry/tensor-algebra.ts)

**Surfaces:** package root

**Usage**

```ts
leviCivitaTensor(d: number, opts?: LeviCivitaOptions): Tensor
```

**See Also:** [`arrayDepth`](arrayDepth.md) · [`arrayReduce`](arrayReduce.md) · [`evaluateTensorExpr`](evaluateTensorExpr.md) · [`hodgeDual`](hodgeDual.md) · [`inner`](inner.md) · [`tensorAdd`](../t-z/tensorAdd.md) · [`tensorContract`](../t-z/tensorContract.md) · [`tensorDimensions`](../t-z/tensorDimensions.md)
<!-- END GENERATED -->

Build the totally antisymmetric Levi-Civita tensor of a given dimension.

## Details

- `tensor.leviCivitaTensor(d, opts?)` returns the rank-`d` tensor of shape `[d, d, ..., d]` whose entry is `+1` for an even permutation of `0 … d-1`, `-1` for an odd permutation and `0` whenever two indices repeat (Wolfram `LeviCivitaTensor[d]`).
- `opts.dtype` sets the storage dtype (default `'float64'`).
- The side length `d` must be an integer in `[1, 8]`.

## Examples

### Basic Examples

```ts
const e3 = tensor.leviCivitaTensor(3);
e3.shape; // => [3, 3, 3]
Array.from(tensor.leviCivitaTensor(2).data); // => [0, 1, -1, 0]
tensor.leviCivitaTensor(2, { dtype: 'float32' }).dtype; // => "float32"
```

## See Also

[`hodgeDual`](hodgeDual.md) contracts with this tensor, and [`antisymmetric`](antisymmetric.md) declares its signature symmetry.
