# ranksum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-inference/rank-sum-test.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-inference/rank-sum-test.ts)

**Surfaces:** functions export

**Usage**

```ts
ranksum(x: Sample, y: Sample, options?: RanksumOptions): RanksumResult
```

<!-- END GENERATED -->

Wilcoxon rank sum test, equivalent to the Mann-Whitney U test.

## Details

- `ranksum(x, y, options)` sums the ranks of `x` in the pooled sample; `tail` is 'both' (default), 'left' or 'right' and `alpha` (default 0.05) the level; NaN values are left out.
- `method` is 'exact' or 'approximate'; the exact method also counts the subsets of the tied ranks, and the default picks exact when `min(nx, ny) < 10` and `nx + ny < 20`.

## Examples

### Basic Examples

```ts
ranksum([1, 2, 3], [4, 5, 6]).pValue; // => 0.1
```

## See Also

[`mannWhitneyTest`](../../tests-of-significance/a-p/mannWhitneyTest.md) is the SciPy form; `signrank` is the paired name without a page; [`somersd`](../../correlation-measures/p-x/somersd.md) measures association instead of a shift.
