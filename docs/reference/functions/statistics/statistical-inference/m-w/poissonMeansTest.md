# poissonMeansTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/exact-and-count-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/exact-and-count-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
poissonMeansTest(k1: number, n1: number, k2: number, n2: number, opts?: PoissonMeansTestOptions): { statistic: number; pValue: number; }
```

**See Also:** [`barnardExact`](../a-l/barnardExact.md) · [`boschlooExact`](../a-l/boschlooExact.md) · [`quantileTest`](quantileTest.md)
<!-- END GENERATED -->

Conditionally exact test of two Poisson rates.

## Details

- `poissonMeansTest(k1, n1, k2, n2, opts?)` compares the rates `k1 / n1` and `k2 / n2` of two independent Poisson processes observed over `n1` and `n2` exposure units.
- The statistic is the rate ratio (or the square-root ratio in the variance-stabilized form that `opts` selects — the conditional exact p-value conditions `K1` on the pooled rate); `opts.alternative` (`'two-sided'` default, `'less'`, `'greater'`) and `opts.confidenceLevel` shape the output.
- The result is `{ statistic, pValue }`.

## Examples

### Basic Examples

```ts
const r = poissonMeansTest(6, 10, 2, 10);
[Math.round(r.statistic * 1e12) / 1e12, Math.round(r.pValue * 1e12) / 1e12];
// => [1.414213562373, 0.174874820944]
```

## See Also

[`fTest`](../a-l/fTest.md) is the normal-theory variance counterpart.
