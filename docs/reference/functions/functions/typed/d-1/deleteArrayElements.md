# deleteArrayElements

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/editing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/editing.ts)

**Surfaces:** functions export

**Usage**

```ts
deleteArrayElements(arr: ArrayManipulationInput, obj: number | readonly number[] | readonly boolean[] | NumericTypedArray, axis?: number | null): ArrayManipulationOutput
```

**See Also:** [`appendArray`](../a-1/appendArray.md) · [`head`](../h-1/head.md) · [`insertArray`](../i-1/insertArray.md) · [`isuniform`](../i-2/isuniform.md) · [`tail`](../t-1/tail.md)
<!-- END GENERATED -->

Delete sub-arrays along an axis (`numpy.delete`), named `deleteElements` because `delete` is a reserved word.

## Details

- `arr` — Array; with no `axis`, it flattens to 1-D first.
- `obj` — Index, index list, boolean mask, or TypedArray of indices; duplicates delete once.

## Examples

### Basic Examples

```ts
deleteArrayElements([1, 2, 3], 1); // => [1, 3]
```

## See Also

[`insertArray`](../i-1/insertArray.md) and [`appendArray`](../a-1/appendArray.md) add elements.
