# head

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/editing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/editing.ts)

**Surfaces:** functions export

**Usage**

```ts
head(a: ArrayManipulationInput, k = 8): ArrayManipulationOutput
```

**See Also:** [`appendArray`](../a-1/appendArray.md) · [`deleteArrayElements`](../d-1/deleteArrayElements.md) · [`insertArray`](../i-1/insertArray.md) · [`isuniform`](../i-2/isuniform.md) · [`tail`](../t-1/tail.md)
<!-- END GENERATED -->

First `k` rows of an array (MATLAB [`head`](head.md), default `k = 8`).

## Details

- `A` — Array input.
- `k` — Row count (default 8), taken along axis 0.

## Examples

### Basic Examples

```ts
head([1, 2, 3, 4, 5], 2); // => [1, 2]
```

## See Also

[[`tail`](../t-1/tail.md)](../t-1/tail.md) takes the last rows.
