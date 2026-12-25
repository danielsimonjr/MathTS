# array

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/coercion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/coercion.ts)

**Surfaces:** functions export

**Usage**

```ts
array(a: ArrayCreationInput, options?: ArrayCoercionOptions): unknown[]
```

**See Also:** [`asarray`](../a-2/asarray.md) · [`asarrayChkfinite`](../a-2/asarrayChkfinite.md) · [`ascontiguousarray`](../a-2/ascontiguousarray.md) · [`copyArray`](../c-3/copyArray.md)
<!-- END GENERATED -->

Coerce a scalar, TypedArray, matrix, tensor, or nested array into a plain nested JS array, copying by default.

## Details

- `a` — Scalar, nested array, TypedArray, matrix, or tensor.
- A plain nested JS array copies by default (`copy: false` keeps the reference); a TypedArray converts element type by value.
- `options` — Optional `{ copy, ndmin }`: `ndmin` promotes the result to at least that many dimensions.

## Examples

### Basic Examples

```ts
array([
  [1, 2],
  [3, 4],
]); // => [[1, 2], [3, 4]]
```

## See Also

[[`asarray`](../a-2/asarray.md)](../a-2/asarray.md) avoids the copy for a plain array, [`copyArray`](../c-3/copyArray.md) deep-copies.
