# barnardExact

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/exact-and-count-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/exact-and-count-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
barnardExact(tableInput: NativeMatrixInput<readonly (readonly number[])[]>, opts?: BarnardExactOptions): Exact2x2Result
```

**See Also:** [`boschlooExact`](boschlooExact.md) · [`poissonMeansTest`](../f-q/poissonMeansTest.md) · [`quantileTest`](../f-q/quantileTest.md)
<!-- END GENERATED -->

Barnard's exact test: the most powerful 2x2 exact test.

## Details

- `barnardExact(table, opts?)` matches `scipy.stats.barnard_exact`: it maximizes the two pooled-p binomial p-values over the nuisance parameter `p` (by search over its range) and returns the maximum as the exact p-value for `opts.alternative` (`'two-sided'` default, `'less'`, `'greater'`) at `opts.pooled` (default `true`).
- The result is `{ statistic, pValue }`, with the statistic the pooled proportion difference (its sign follows the alternative); a degenerate 2x2 table throws.

## Examples

### Basic Examples

```ts
const r = barnardExact([
  [8, 2],
  [1, 5],
]);
[Math.round(r.statistic * 1e12) / 1e12, Math.round(r.pValue * 1e12) / 1e12];
// => [2.472280184803, 0.021270751953]
```

## See Also

[`fisherExact`](../f-q/fisherExact.md) conditions on the margins instead of maximizing over `p`.
