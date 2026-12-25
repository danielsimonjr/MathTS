# repeat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/rearranging.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/rearranging.ts)

**Surfaces:** functions export

**Usage**

```ts
repeat(a: ArrayManipulationInput, repeats: number | readonly number[] | NumericTypedArray, axis?: number | null): ArrayManipulationOutput
```

**See Also:** [`circshift`](../c-2/circshift.md) · [`flip`](../f-1/flip.md) · [`fliplr`](../f-1/fliplr.md) · [`flipud`](../f-1/flipud.md) · [`roll`](../r-2/roll.md) · [`rot90`](../r-2/rot90.md) · [`tile`](../t-1/tile.md)
<!-- END GENERATED -->

Repeat elements of an array (`numpy.repeat`).

## Details

- `a` — Array whose elements repeat.
- `repeats` — One count per element, a single count for all, or a TypedArray of counts.
- `axis` — Optional working axis.

## Examples

### Basic Examples

```ts
repeat([1, 2], 2); // => [1, 1, 2, 2]
```

## See Also

[[`tile`](../t-1/tile.md)](../t-1/tile.md) repeats the whole array, [[`repelem`](repelem.md)](repelem.md) is the MATLAB form.
