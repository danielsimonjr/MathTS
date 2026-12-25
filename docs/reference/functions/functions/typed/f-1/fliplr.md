# fliplr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/rearranging.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/rearranging.ts)

**Surfaces:** functions export

**Usage**

```ts
fliplr(m: ArrayManipulationInput): ArrayManipulationOutput
```

**See Also:** [`circshift`](../c-2/circshift.md) · [`flip`](flip.md) · [`flipud`](flipud.md) · [`repeat`](../r-1/repeat.md) · [`roll`](../r-2/roll.md) · [`rot90`](../r-2/rot90.md) · [`tile`](../t-1/tile.md)
<!-- END GENERATED -->

Reverse the order of elements along axis 1, left to right (`numpy.fliplr`).

## Details

- `m` — At-least-2-D array input.

## Examples

### Basic Examples

```ts
fliplr([
  [1, 2],
  [3, 4],
]); // => [[2, 1], [4, 3]]
```

## See Also

[[`flipud`](flipud.md)](flipud.md) reverses axis 0, [[`flip`](flip.md)](flip.md) takes arbitrary axes.
