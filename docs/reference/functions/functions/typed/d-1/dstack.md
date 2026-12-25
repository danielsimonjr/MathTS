# dstack

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/stacking.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/stacking.ts)

**Surfaces:** functions export

**Usage**

```ts
dstack(arrays: readonly ArrayManipulationInput[]): ArrayManipulationOutput
```

**See Also:** [`columnStack`](../c-3/columnStack.md) · [`concatenate`](../c-3/concatenate.md) · [`hstack`](../h-3/hstack.md) · [`stack`](../s-2/stack.md) · [`vertcat`](../u-v/vertcat.md) · [`vstack`](../u-v/vstack.md)
<!-- END GENERATED -->

Stack arrays depth-wise along axis 2 (`numpy.dstack`).

## Details

- `arrays` — Sequence of arrays; 0-D promotes to `[1, 1, 1]`, 1-D to `[1, n, 1]`, 2-D to `[m, n, 1]`.

## Examples

### Basic Examples

```ts
dstack([
  [
    [1, 2],
    [3, 4],
  ],
  [
    [5, 6],
    [7, 8],
  ],
]); // => [[[1, 5], [2, 6]], [[3, 7], [4, 8]]]
```

## See Also

[[`hstack`](../h-3/hstack.md)](../h-3/hstack.md) and [[`vstack`](../u-v/vstack.md)](../u-v/vstack.md) join the first two axes.
