# conjugate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-tensor`](https://www.npmjs.com/package/@danielsimonjr/mathts-tensor)

**Source:** [`tensor/src/operations/ndarray/public.ts`](https://github.com/danielsimonjr/MathTS/blob/main/tensor/src/operations/ndarray/public.ts)

**Surfaces:** package root

**Usage**

```ts
conjugate(t: Tensor): Tensor
```

**See Also:** [`argpartition`](argpartition.md) · [`argsort`](argsort.md) · [`einsum`](einsum.md) · [`einsumPath`](einsumPath.md) · [`partition`](partition.md) · [`searchsorted`](searchsorted.md)
<!-- END GENERATED -->

Return the element-wise complex conjugate of a tensor.

## Details

- `tensor.conjugate(t)` negates the imaginary part of every element of the complex `Tensor` `t` and leaves the real parts and the shape unchanged.
- For a real dtype (`float16` through `float64` and integer, boolean dtypes) the method returns a clone rather than a copy-free alias, so the input is never shared.

## Examples

### Basic Examples

```ts
const z = tensor.complex128([
  [1, 2],
  [3, 4],
]);
Array.from(tensor.conjugate(z).rawData); // => [1, 0, 2, 0, 3, 0, 4, 0]
Array.from(tensor.conjugate(tensor.Tensor.fromArray([1, 2])).data); // => [1, 2]
```

## See Also

[`complex128`](<../../(root)/a-f/complex128.md>) and [`complex64`](<../../(root)/a-f/complex64.md>) build the complex tensors this operation negates, and [`hermitian`](hermitian.md) declares conjugate symmetry symbolically.
