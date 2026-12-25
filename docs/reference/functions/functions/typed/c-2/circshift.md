# circshift

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/rearranging.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/rearranging.ts)

**Surfaces:** functions export

**Usage**

```ts
circshift(a: ArrayManipulationInput, k: number | readonly number[] | NumericTypedArray, dim?: number): ArrayManipulationOutput
```

**See Also:** [`flip`](../f-1/flip.md) · [`fliplr`](../f-1/fliplr.md) · [`flipud`](../f-1/flipud.md) · [`repeat`](../r-1/repeat.md) · [`roll`](../r-2/roll.md) · [`rot90`](../r-2/rot90.md) · [`tile`](../t-1/tile.md)
<!-- END GENERATED -->

Circularly shift array elements (MATLAB [`circshift`](circshift.md)).

## Details

- `a` — Array to shift.
- `K` — Integer shift along the first non-singleton dimension, a per-dimension shift list, or a shift with an explicit 0-based `dim`.
- MATLAB's 1-based `dim` maps to MathTS's 0-based one.

## Examples

### Basic Examples

```ts
circshift([1, 2, 3], 1); // => [3, 1, 2]
```

## See Also

[[`roll`](../r-2/roll.md)](../r-2/roll.md) is the NumPy spelling, [[`flip`](../f-1/flip.md)](../f-1/flip.md) reverses.
