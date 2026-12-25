# insertArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/editing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/editing.ts)

**Surfaces:** functions export

**Usage**

```ts
insertArray(arr: ArrayManipulationInput, obj: number | readonly number[] | readonly boolean[] | NumericTypedArray, values: ArrayManipulationInput, axis?: number | null): ArrayManipulationOutput
```

**See Also:** [`appendArray`](../a-1/appendArray.md) · [`deleteArrayElements`](../d-1/deleteArrayElements.md) · [`head`](../h-1/head.md) · [`isuniform`](../i-2/isuniform.md) · [`tail`](../t-1/tail.md)
<!-- END GENERATED -->

Insert values before an index (or indices) along an axis (`numpy.insert`).

## Details

- `arr` — Array to insert into.
- `obj` — Index, index list, boolean mask, or TypedArray of indices; negative indices count from the end.
- `values` — Values to insert.

## Examples

### Basic Examples

```ts
insertArray([1, 2, 3], 1, 9); // => [1, 9, 2, 3]
```

## See Also

[`appendArray`](../a-1/appendArray.md) adds at the end, [`deleteArrayElements`](../d-1/deleteArrayElements.md) deletes.
