# asarray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/coercion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/coercion.ts)

**Surfaces:** functions export

**Usage**

```ts
asarray(a: ArrayCreationInput, options?: ArrayCoercionOptions): unknown[]
```

**See Also:** [`array`](../a-1/array.md) · [`asarrayChkfinite`](asarrayChkfinite.md) · [`ascontiguousarray`](ascontiguousarray.md) · [`copyArray`](../c-3/copyArray.md)
<!-- END GENERATED -->

Convert input to a plain nested JS array without copying an already-plain nested array.

## Details

- `a` — Scalar, nested array, TypedArray, matrix, or tensor.
- When `a` is a plain nested JS array with no inner TypedArrays and `ndmin` is satisfied, the same reference returns.

## Examples

### Basic Examples

```ts
asarray(5); // => [5]
asarray([[1, 2]]); // => [[1, 2]]
```

## See Also

[[`array`](../a-1/array.md)](../a-1/array.md) always copies by default, [`asarrayChkfinite`](asarrayChkfinite.md) also checks values.
