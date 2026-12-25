# block

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-creation/matrices.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-creation/matrices.ts)

**Surfaces:** functions export

**Usage**

```ts
block(arrays: unknown): unknown
```

**See Also:** [`diagMatrix`](../d-1/diagMatrix.md) · [`diagflat`](../d-1/diagflat.md) · [`repelem`](../r-1/repelem.md) · [`repmat`](../r-1/repmat.md) · [`tri`](../t-1/tri.md)
<!-- END GENERATED -->

Assemble a block matrix from nested block arrays (NumPy [`block`](block.md)).

## Details

- `arrays` — Nested array of blocks; innermost lists concatenate along the last axis.
- Blocks of lower rank promote with singleton axes; equally ranked blocks concatenate along axes in turn.

## Examples

### Basic Examples

```ts
block([
  [1, 2],
  [3, 4],
]); // => [[1, 2], [3, 4]]
```

## See Also

[[`concatenate`](../c-3/concatenate.md)](../c-3/concatenate.md) joins along one axis, [[`hstack`](../h-3/hstack.md)](../h-3/hstack.md) and [[`vstack`](../u-v/vstack.md)](../u-v/vstack.md) fix the axis.
