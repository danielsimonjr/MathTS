# hstack

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/stacking.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/stacking.ts)

**Surfaces:** functions export

**Usage**

```ts
hstack(arrays: readonly ArrayManipulationInput[]): ArrayManipulationOutput
```

**See Also:** [`columnStack`](../c-3/columnStack.md) · [`concatenate`](../c-3/concatenate.md) · [`dstack`](../d-1/dstack.md) · [`stack`](../s-2/stack.md) · [`vertcat`](../u-v/vertcat.md) · [`vstack`](../u-v/vstack.md)
<!-- END GENERATED -->

Stack arrays horizontally, column-wise (`numpy.hstack`).

## Details

- `arrays` — Sequence of arrays; 0-D inputs promote to 1-D, and a first 1-D member joins along axis 0.

## Examples

### Basic Examples

```ts
hstack([
  [[1], [2]],
  [[3], [4]],
]); // => [[1, 3], [2, 4]]
```

## See Also

[[`vstack`](../u-v/vstack.md)](../u-v/vstack.md) joins rows, [[`concatenate`](../c-3/concatenate.md)](../c-3/concatenate.md) takes an axis.
