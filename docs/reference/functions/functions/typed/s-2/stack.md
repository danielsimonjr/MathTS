# stack

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/stacking.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/stacking.ts)

**Surfaces:** functions export

**Usage**

```ts
stack(arrays: readonly ArrayManipulationInput[], axis = 0): ArrayManipulationOutput
```

**See Also:** [`columnStack`](../c-3/columnStack.md) · [`concatenate`](../c-3/concatenate.md) · [`dstack`](../d-1/dstack.md) · [`hstack`](../h-3/hstack.md) · [`vertcat`](../u-v/vertcat.md) · [`vstack`](../u-v/vstack.md)
<!-- END GENERATED -->

Join equally shaped arrays along a new axis (`numpy.stack`).

## Details

- `arrays` — Sequence of arrays with the exact same shape.
- `axis` — Position of the new axis in `[-(ndim + 1), ndim]`; default 0.
- The result has rank `ndim + 1`.

## Examples

### Basic Examples

```ts
stack(
  [
    [1, 2],
    [3, 4],
  ],
  0
); // => [[1, 2], [3, 4]]
```

## See Also

[[`concatenate`](../c-3/concatenate.md)](../c-3/concatenate.md) joins along an existing axis, [[`unstack`](../u-v/unstack.md)](../u-v/unstack.md) is the inverse.
