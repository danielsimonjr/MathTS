# rot90

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/rearranging.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/rearranging.ts)

**Surfaces:** functions export

**Usage**

```ts
rot90(m: ArrayManipulationInput, k = 1, axes: readonly [number, number] | readonly number[] = [0, 1]): ArrayManipulationOutput
```

**See Also:** [`circshift`](../c-2/circshift.md) · [`flip`](../f-1/flip.md) · [`fliplr`](../f-1/fliplr.md) · [`flipud`](../f-1/flipud.md) · [`repeat`](../r-1/repeat.md) · [`roll`](roll.md) · [`tile`](../t-1/tile.md)
<!-- END GENERATED -->

Rotate an array by 90 degrees counter-clockwise `k` times in the plane of two axes (`numpy.rot90`).

## Details

- `m` — Array to rotate.
- `k` — Quarter-turn count (default 1).
- `options` — `{ axes }` names the rotation plane (default the first two axes).

## Examples

### Basic Examples

```ts
rot90([
  [1, 2],
  [3, 4],
]); // => [[2, 4], [1, 3]]
```

## See Also

[[`flip`](../f-1/flip.md)](../f-1/flip.md) and [[`fliplr`](../f-1/fliplr.md)](../f-1/fliplr.md) reverse instead of rotating.
