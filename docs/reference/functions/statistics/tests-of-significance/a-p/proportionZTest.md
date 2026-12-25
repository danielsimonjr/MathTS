# proportionZTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/paired-and-proportions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/paired-and-proportions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
proportionZTest(countInput: number | [number, number] | VectorMatrix, nobsInput: number | [number, number] | VectorMatrix, value?: number): ProportionZResult
```

**See Also:** [`binomialTest`](binomialTest.md) · [`pairedZTest`](pairedZTest.md) · [`studentTTestPaired`](../s-t/studentTTestPaired.md)
<!-- END GENERATED -->

Large-sample z test of one proportion or of two proportions.

## Details

- One-sample: `proportionZTest(successes, n, p0)` tests the observed share against `p0` (default 0.5).
- Two-sample: `proportionZTest([s1, s2], [n1, n2])` tests equal shares with the pooled-variance z.

## Examples

### Basic Examples

```ts
proportionZTest(40, 100, 0.5); // => { statistic: -1.9999999999999996, pValue: 0.04550026389635864 }
proportionZTest([40, 30], [100, 100]); // => { statistic: 1.4824986333222028, pValue: 0.13820766697402576 }
```

## See Also

{binomialTest@tests-of-significance} is the exact form; {proportionCI@tests-of-significance} gives the interval.
