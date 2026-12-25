# tile

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/rearranging.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/rearranging.ts)

**Surfaces:** functions export

**Usage**

```ts
tile(a: ArrayManipulationInput, reps: number | readonly number[] | NumericTypedArray): ArrayManipulationOutput
```

**See Also:** [`circshift`](../c-2/circshift.md) · [`flip`](../f-1/flip.md) · [`fliplr`](../f-1/fliplr.md) · [`flipud`](../f-1/flipud.md) · [`repeat`](../r-1/repeat.md) · [`roll`](../r-2/roll.md) · [`rot90`](../r-2/rot90.md)
<!-- END GENERATED -->

Construct an array by repeating it the given number of times per axis, right-aligned (`numpy.tile`).

## Details

- `A` — Array to tile.
- `reps` — Per-axis repeat counts; shapes right-align and leading size-1 axes are prepended as needed.
- Unlike MATLAB [`repmat`](../r-1/repmat.md), the alignment is right-aligned rather than leading.

## Examples

### Basic Examples

```ts
tile([1, 2], 2); // => [1, 2, 1, 2]
```

## See Also

[[`repeat`](../r-1/repeat.md)](../r-1/repeat.md) repeats elements, [[`repmat`](../r-1/repmat.md)](../r-1/repmat.md) tiles left-aligned.
