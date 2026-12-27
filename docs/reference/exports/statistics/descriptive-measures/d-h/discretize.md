# discretize

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/group-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/group-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
discretize(x: NumericVec, edgesOrNumBins: number | readonly number[], opts?: DiscretizeOptions<number>): number[]
discretize<T>(x: NumericVec, edgesOrNumBins: number | readonly number[], values: readonly T[], opts?: Omit<DiscretizeOptions<T>, 'values'>): (T | undefined)[]
```

**See Also:** [`accumarray`](../_-c/accumarray.md) · [`findgroups`](findgroups.md) · [`groupcounts`](groupcounts.md) · [`groupfilter`](groupfilter.md) · [`groupsummary`](groupsummary.md) · [`grouptransform`](grouptransform.md) · [`normalize`](../m-o/normalize.md) · [`splitapply`](../s/splitapply.md)
<!-- END GENERATED -->

Bin continuous numeric data into discrete indices (`discretize` parity).

## Details

- Returns **1-based** bin numbers `1..k`; a bin count builds equal-width edges, or pass explicit non-decreasing edges (length at least 2).
- Values outside the outer edges or NaN yield NaN; `{ includedEdge: 'right' }` makes bins `(eᵢ, eᵢ₊₁]` instead of the default `[eᵢ, eᵢ₊₁)`.
- `{ values }` maps each bin to an entry of a per-bin array; out-of-range values then give `undefined`.

## Examples

### Basic Examples

```ts
discretize([1, 2, 3, 4, 5], [0, 3, 6]); // => [1, 1, 2, 2, 2]
discretize([1, 2, 3, 4, 5], [0, 3, 6], ['lo', 'hi']); // => ['lo', 'lo', 'hi', 'hi', 'hi']
```

## See Also

[`histcounts`](histcounts.md) counts the bins instead of labeling the values.
