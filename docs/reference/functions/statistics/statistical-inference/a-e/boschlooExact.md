# boschlooExact

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/exact-and-count-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/exact-and-count-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
boschlooExact(tableInput: NativeMatrixInput<readonly (readonly number[])[]>, opts?: BoschlooExactOptions): Exact2x2Result
```

**See Also:** [`barnardExact`](barnardExact.md) · [`poissonMeansTest`](../f-q/poissonMeansTest.md) · [`quantileTest`](../f-q/quantileTest.md)
<!-- END GENERATED -->

Boschloo's exact test: Fisher's test made uniformly more powerful.

## Details

- `boschlooExact(table, opts?)` matches `scipy.stats.boschloo_exact`: it takes Fisher's conditional p-value as the statistic and maximizes it over the nuisance binomial proportion, for `opts.alternative` (`'greater'` default, `'less'`, `'two-sided'`).
- The result is `{ statistic, pValue }` where the statistic is the maximized Fisher p-value and the result p-value the maximized Boschloo one.

## Examples

### Basic Examples

```ts
const r = boschlooExact([
  [8, 2],
  [1, 5],
]);
[Math.round(r.statistic * 1e12) / 1e12, Math.round(r.pValue * 1e12) / 1e12];
// => [0.024475524476, 0.024384872264]
```

## See Also

[`barnardExact`](barnardExact.md) maximizes the pooled-p binomial p-value instead.
