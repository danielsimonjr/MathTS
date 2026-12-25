# asarrayChkfinite

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/coercion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/coercion.ts)

**Surfaces:** functions export

**Usage**

```ts
asarrayChkfinite(a: ArrayCreationInput): unknown[]
```

**See Also:** [`array`](../a-1/array.md) · [`asarray`](asarray.md) · [`ascontiguousarray`](ascontiguousarray.md) · [`copyArray`](../c-3/copyArray.md)
<!-- END GENERATED -->

Convert input to a plain numeric array and throw when any element is `NaN` or infinite (`numpy.asarray_chkfinite`).

## Details

- `a` — Nested numeric array, TypedArray, matrix, or tensor.
- A non-number or non-finite leaf throws (`TypeError` for non-numbers, `RangeError` for `NaN` or `±Infinity`).

## Examples

### Basic Examples

```ts
asarrayChkfinite([1, 2]); // => [1, 2]
```

## See Also

[[`asarray`](asarray.md)](asarray.md) skips the finiteness check.
