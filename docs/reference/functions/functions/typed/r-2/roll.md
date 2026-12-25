# roll

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/rearranging.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/rearranging.ts)

**Surfaces:** functions export

**Usage**

```ts
roll(a: ArrayManipulationInput, shift: number | readonly number[] | NumericTypedArray, axis?: number | readonly number[] | NumericTypedArray | null): ArrayManipulationOutput
```

**See Also:** [`circshift`](../c-2/circshift.md) · [`flip`](../f-1/flip.md) · [`fliplr`](../f-1/fliplr.md) · [`flipud`](../f-1/flipud.md) · [`repeat`](../r-1/repeat.md) · [`rot90`](rot90.md) · [`tile`](../t-1/tile.md)
<!-- END GENERATED -->

Roll array elements circularly by per-axis shifts (`numpy.roll`).

## Details

- `a` — Array to roll.
- `shift` — Shift or per-axis shift list; a shift past the axis length wraps.
- `axis` — Optional axis restriction.

## Examples

### Basic Examples

```ts
roll([1, 2, 3], 1); // => [3, 1, 2]
```

## See Also

[[`circshift`](../c-2/circshift.md)](../c-2/circshift.md) is the MATLAB spelling.
