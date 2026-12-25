# flip

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-manipulation/rearranging.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-manipulation/rearranging.ts)

**Surfaces:** functions export

**Usage**

```ts
flip(m: ArrayManipulationInput, axis?: number | readonly number[] | NumericTypedArray | null): ArrayManipulationOutput
```

**See Also:** [`circshift`](../c-2/circshift.md) · [`fliplr`](fliplr.md) · [`flipud`](flipud.md) · [`repeat`](../r-1/repeat.md) · [`roll`](../r-2/roll.md) · [`rot90`](../r-2/rot90.md) · [`tile`](../t-1/tile.md)
<!-- END GENERATED -->

Reverse the order of elements along one or more axes (`numpy.flip`).

## Details

- `m` — Array to reverse.
- `axis` — Axis or axis list (default: every axis).

## Examples

### Basic Examples

```ts
flip([1, 2, 3]); // => [3, 2, 1]
```

## See Also

[[`fliplr`](fliplr.md)](fliplr.md) and [[`flipud`](flipud.md)](flipud.md) fix the axis, [[`rot90`](../r-2/rot90.md)](../r-2/rot90.md) rotates.
