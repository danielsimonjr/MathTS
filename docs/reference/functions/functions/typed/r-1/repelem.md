# repelem

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
repelem(a: ArrayCreationInput, ...counts: readonly (number | readonly number[])[]): NestedValues<unknown>
```

**See Also:** [`block`](../b-2/block.md) · [`diagMatrix`](../d-1/diagMatrix.md) · [`diagflat`](../d-1/diagflat.md) · [`repmat`](repmat.md) · [`tri`](../t-1/tri.md)
<!-- END GENERATED -->

Repeat each element of an array a per-element count of times (MATLAB [`repelem`](repelem.md)).

## Details

- `a` — Array to expand.
- [`counts`](../../../statistics/descriptive-measures/a-c/Counts.md) — One non-negative count per element, or a single count applied to every element; a per-axis spec must match the axis length.

## Examples

### Basic Examples

```ts
repelem([1, 2], 2); // => [1, 1, 2, 2]
```

## See Also

[[`repmat`](repmat.md)](repmat.md) tiles whole blocks.
