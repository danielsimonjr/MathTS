# concatenate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/stacking.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/stacking.ts)

**Surfaces:** functions export

**Usage**

```ts
concatenate(arrays: readonly ArrayManipulationInput[], axis: number | null = 0): ArrayManipulationOutput
```

**See Also:** [`columnStack`](columnStack.md) · [`dstack`](../d-1/dstack.md) · [`hstack`](../h-3/hstack.md) · [`stack`](../s-2/stack.md) · [`vertcat`](../u-v/vertcat.md) · [`vstack`](../u-v/vstack.md)
<!-- END GENERATED -->

Join arrays along an axis, or flatten when `axis` is `null` (`numpy.concatenate`).

## Details

- `arrays` — Sequence of arrays with matching other axes.
- `axis` — Working axis, default 0; `axis: null` flattens first. The mathjs-compatible `concat` stays untouched.

## Examples

### Basic Examples

```ts
concatenate([[[1], [2]], [[3]]]); // => [[1], [2], [3]]
```

## See Also

[[`stack`](../s-2/stack.md)](../s-2/stack.md) adds a new axis, [[`hstack`](../h-3/hstack.md)](../h-3/hstack.md)/[[`vstack`](../u-v/vstack.md)](../u-v/vstack.md) fix the axis.
