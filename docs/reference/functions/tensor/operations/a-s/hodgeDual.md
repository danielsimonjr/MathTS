# hodgeDual

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/symmetry/tensor-algebra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/symmetry/tensor-algebra.ts)

**Surfaces:** package root

**Usage**

```ts
hodgeDual(tensor: Tensor, d?: number): Tensor
```

**See Also:** [`arrayDepth`](arrayDepth.md) · [`arrayReduce`](arrayReduce.md) · [`evaluateTensorExpr`](evaluateTensorExpr.md) · [`inner`](inner.md) · [`leviCivitaTensor`](leviCivitaTensor.md) · [`tensorAdd`](../t-z/tensorAdd.md) · [`tensorContract`](../t-z/tensorContract.md) · [`tensorDimensions`](../t-z/tensorDimensions.md)
<!-- END GENERATED -->

Compute the Euclidean Hodge dual of a hypercubic antisymmetric tensor.

## Details

- `tensor.hodgeDual(tensor, d?)` computes `(⋆T)[j...] = (1 / r!) Σ T[i...] ε[i... j...]` for a hypercubic rank-`r` tensor of side `d`, exactly as Wolfram `HodgeDual`.
- `d` defaults to the tensor axis length; ranks `0` through `d` are accepted, and the rank-0 scalar form requires `d` explicitly. The result is a hypercubic tensor of rank `d - r`.
- For every antisymmetric `T`, the involution `hodgeDual(hodgeDual(T)) = (-1)^(r · (d - r)) · T` holds; when the intermediate has rank 0 the second call needs the ambient `d` again.
- The side length stays in `[1, 8]`, and the output keeps complex dtypes complex; a real input preserves `float`/`float32` and widens integers to `float64`.

## Examples

### Basic Examples

```ts
const e2 = tensor.leviCivitaTensor(2);
const star = tensor.hodgeDual(e2);
star.shape; // => []
Array.from(star.data); // => [1]
Array.from(tensor.hodgeDual(tensor.hodgeDual(e2), 2).data); // => [0, 1, -1, 0]
```

## See Also

[`leviCivitaTensor`](leviCivitaTensor.md) provides the ε factors, and [`antisymmetric`](antisymmetric.md) declares the symmetry every Hodge identity assumes.
