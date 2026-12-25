# columnStack

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/stacking.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/stacking.ts)

**Surfaces:** functions export

**Usage**

```ts
columnStack(arrays: readonly ArrayManipulationInput[]): ArrayManipulationOutput
```

**See Also:** [`concatenate`](concatenate.md) · [`dstack`](../d-1/dstack.md) · [`hstack`](../h-3/hstack.md) · [`stack`](../s-2/stack.md) · [`vertcat`](../u-v/vertcat.md) · [`vstack`](../u-v/vstack.md)
<!-- END GENERATED -->

Stack 1-D arrays as columns of a 2-D array (`numpy.column_stack`).

## Details

- `arrays` — Sequence of arrays; 2-D+ members join along axis 1, and any mix of ranks works with matching non-column shapes.
- Unlike `matrixFromColumns` (vectors only), higher-rank inputs are accepted.

## Examples

### Basic Examples

```ts
columnStack([
  [1, 2],
  [3, 4],
]); // => [[1, 3], [2, 4]]
```

## See Also

[[`hstack`](../h-3/hstack.md)](../h-3/hstack.md) broadcasts for 1-D members, [[`stack`](../s-2/stack.md)](../s-2/stack.md) adds an axis.
