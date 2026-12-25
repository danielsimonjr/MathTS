# appendArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/editing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/editing.ts)

**Surfaces:** functions export

**Usage**

```ts
appendArray(arr: ArrayManipulationInput, values: ArrayManipulationInput, axis?: number | null): ArrayManipulationOutput
```

**See Also:** [`deleteArrayElements`](../d-1/deleteArrayElements.md) · [`head`](../h-1/head.md) · [`insertArray`](../i-1/insertArray.md) · [`isuniform`](../i-2/isuniform.md) · [`tail`](../t-1/tail.md)
<!-- END GENERATED -->

Append values to the end of an array (`numpy.append`).

## Details

- `arr` — Array to extend.
- `values` — Values appended after the existing elements along the chosen axis.

## Examples

### Basic Examples

```ts
appendArray([1, 2], [3, 4]); // => [1, 2, 3, 4]
```

## See Also

[`insertArray`](../i-1/insertArray.md) inserts mid-array, [`deleteArrayElements`](../d-1/deleteArrayElements.md) removes.
