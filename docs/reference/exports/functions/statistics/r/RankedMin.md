# RankedMin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`statistics/src/descriptive-measures/ranked-extremes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/ranked-extremes.ts)

**Surfaces:** functions export

**Usage**

```ts
RankedMin(list: readonly number[] | Float64Array, n: number): number
```

**See Also:** [`RankedMax`](RankedMax.md)
<!-- END GENERATED -->

The n-th smallest element of a list (Wolfram `RankedMin`).

## Details

- `n` is the rank, from `1` (the minimum) to the length. A negative `n` gives the `|n|`-th largest element, mirroring the negative-rank rule of [`RankedMax`](RankedMax.md).
- The list must hold only numbers and be an array or a `Float64Array`; a NaN throws, and zero or a rank with magnitude above the list length throws a `RangeError`.
- Internally the call delegates to `RankedMax` with the rank negated, so the two functions share one validation path and one selection.

## Examples

### Basic Examples

```ts
RankedMin([3, 1, 4, 1, 5], 3); // => 3
RankedMin([3, 1, 4, 1, 5], -1); // => 5
RankedMin([3, 1, 4, 1, 5], -2); // => 4
```

### Properties and Relations

Each copy of a repeated value occupies a rank. Negating the rank in the companion function selects the same observation.

```ts
const scores = [4, 4, 9];
RankedMin(scores, 2); // => 4
RankedMax(scores, -2); // => 4
```

## See Also

[`RankedMax`](RankedMax.md) reads the same list from the large end.
