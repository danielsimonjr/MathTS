# binomialTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/paired-and-proportions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/paired-and-proportions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
binomialTest(successes: number, n: number, p?: f64, optsOrAlt?: BinomialTestOptions | TestAlternative): { statistic: f64; pValue: f64; }
```

**See Also:** [`pairedZTest`](pairedZTest.md) · [`proportionZTest`](proportionZTest.md) · [`studentTTestPaired`](../s-t/studentTTestPaired.md)
<!-- END GENERATED -->

Exact binomial test of a success count against a probability.

## Details

- `binomialTest(successes, n, p?, alternative?)`: 'two-sided' (default) uses the method-of-small-p value, 'less' is `P(X <= successes)` and 'greater' is `P(X >= successes)`.
- `p` outside (0, 1) gives a NaN p-value; the `statistic` is the observed share `successes / n`.

## Examples

### Basic Examples

```ts
binomialTest(8, 20, 0.5); // => { statistic: 0.4, pValue: 0.5034446716308604 }
binomialTest(4, 6, 0.5, { alternative: 'greater' }); // => { statistic: 0.6666666666666666, pValue: 0.34374999999999983 }
```

## See Also

[`proportionZTest`](proportionZTest.md) is the large-sample form; [`binofit`](../../matlab-fitting/b-w/binofit.md) gives exact limits.
