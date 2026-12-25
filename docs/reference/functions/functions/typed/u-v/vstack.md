# vstack

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/stacking.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/stacking.ts)

**Surfaces:** functions export

**Usage**

```ts
vstack(arrays: readonly ArrayManipulationInput[]): ArrayManipulationOutput
```

**See Also:** [`columnStack`](../c-3/columnStack.md) · [`concatenate`](../c-3/concatenate.md) · [`dstack`](../d-1/dstack.md) · [`hstack`](../h-3/hstack.md) · [`stack`](../s-2/stack.md) · [`vertcat`](vertcat.md)
<!-- END GENERATED -->

Stack arrays vertically, row-wise (`numpy.vstack`).

## Details

- `arrays` — Sequence of arrays; 0-D promotes to `[1, 1]`, 1-D length `n` to `[1, n]`.

## Examples

### Basic Examples

```ts
vstack([
  [1, 2],
  [3, 4],
]); // => [[1, 2], [3, 4]]
```

## See Also

[[`hstack`](../h-3/hstack.md)](../h-3/hstack.md) joins columns.
