# copyArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/coercion.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/coercion.ts)

**Surfaces:** functions export

**Usage**

```ts
copyArray(a: ArrayCreationInput): unknown
```

**Aliases:** `copy`

**See Also:** [`array`](../a-1/array.md) · [`asarray`](../a-2/asarray.md) · [`asarrayChkfinite`](../a-2/asarrayChkfinite.md) · [`ascontiguousarray`](../a-2/ascontiguousarray.md)
<!-- END GENERATED -->

Independent deep copy of a nested numeric array or TypedArray, preserving the view type of a TypedArray.

## Details

- `a` — Nested array or numeric TypedArray.
- Nested arrays copy recursively; a `Float64Array` stays a `Float64Array`, an `Int32Array` stays an `Int32Array`, and so on.

## Examples

### Basic Examples

```ts
copyArray([
  [1, 2],
  [3, 4],
]); // => [[1, 2], [3, 4]]
copyArray(Float64Array.of(1, 2)).constructor === Float64Array; // => true
```

## See Also

[[`array`](../a-1/array.md)](../a-1/array.md) coerces instead of pure-copying.
