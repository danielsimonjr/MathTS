# flipud

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/rearranging.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/rearranging.ts)

**Surfaces:** functions export

**Usage**

```ts
flipud(m: ArrayManipulationInput): ArrayManipulationOutput
```

**See Also:** [`circshift`](../c-2/circshift.md) · [`flip`](flip.md) · [`fliplr`](fliplr.md) · [`repeat`](../r-1/repeat.md) · [`roll`](../r-2/roll.md) · [`rot90`](../r-2/rot90.md) · [`tile`](../t-1/tile.md)
<!-- END GENERATED -->

Reverse the order of elements along axis 0, top to bottom (`numpy.flipud`).

## Details

- `m` — At-least-2-D array input.

## Examples

### Basic Examples

```ts
flipud([
  [1, 2],
  [3, 4],
]); // => [[3, 4], [1, 2]]
```

## See Also

[[`fliplr`](fliplr.md)](fliplr.md) reverses axis 1.
