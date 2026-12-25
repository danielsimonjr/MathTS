# multcompare

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/matlab-inference/multiple-comparison-intervals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/matlab-inference/multiple-comparison-intervals.ts)

**Surfaces:** functions export

**Usage**

```ts
multcompare(groups: readonly ArrayLike<number>[] | AnovaSummary | RankSummary, options?: MultcompareOptions): MultcompareResult
```

<!-- END GENERATED -->

Multiple comparisons of group means with simultaneous confidence intervals.

## Details

- The input is the groups themselves (a one-way analysis of variance, NaN values left out), the summary `{ means, n, df, s }` of one, or the mean ranks of a Kruskal-Wallis or Friedman test.
- `criticalValueType` is 'tukey-kramer' (default), 'dunnett', 'bonferroni', 'scheffe' or 'hsd'; 'tukey-kramer' and 'dunnett' integrate numerically, also for groups of unequal size. `controlGroup` fixes the reference group of 'dunnett'; `alpha` (default 0.05) widens the intervals.
- Each row of `comparisons` carries the two group indices, the difference, its interval and the p-value.

## Examples

### Basic Examples

```ts
const r = multcompare(
  [
    [1, 2, 3],
    [2, 3, 4],
    [7, 8, 9],
  ],
  { criticalValueType: 'bonferroni' }
);
r.comparisons[1].groups; // => [0, 2]
r.comparisons[1].pValue; // => 0.0009749240378132522
```

## See Also

[`anova`](../../tests-of-significance/a-p/anova.md) runs the analysis of variance first; [`meanEffectSize`](meanEffectSize.md) compares two samples directly.
