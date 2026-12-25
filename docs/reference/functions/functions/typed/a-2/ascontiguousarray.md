# ascontiguousarray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/coercion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/coercion.ts)

**Surfaces:** functions export

**Usage**

```ts
ascontiguousarray(a: ArrayCreationInput): Float64Array
```

**See Also:** [`array`](../a-1/array.md) · [`asarray`](asarray.md) · [`asarrayChkfinite`](asarrayChkfinite.md) · [`copyArray`](../c-3/copyArray.md)
<!-- END GENERATED -->

Return a contiguous row-major `Float64Array` view or copy of the input (`numpy.ascontiguousarray`).

## Details

- `a` — Scalar, nested array, TypedArray, matrix, or tensor.
- A `Float64Array` input returns directly; another numeric TypedArray converts; anything else flattens in row-major (C) order into a new `Float64Array`.

## Examples

### Basic Examples

```ts
ascontiguousarray([
  [1, 2],
  [3, 4],
]); // => [1, 2, 3, 4]
```

## See Also

[[`array`](../a-1/array.md)](../a-1/array.md) produces nested arrays instead.
