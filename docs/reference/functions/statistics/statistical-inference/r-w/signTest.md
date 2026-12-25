# signTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/nonparametric-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/nonparametric-tests.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
signTest(x: Vec | VectorMatrix, medianValue?: number): { statistic: number; pValue: number; nPos: number; nNeg: number; }
```

**See Also:** [`gTest`](../f-q/gTest.md) · [`jackknife`](../f-q/jackknife.md) · [`moodMedianTest`](../f-q/moodMedianTest.md) · [`powerDivergence`](../f-q/powerDivergence.md) · [`runsTest`](runsTest.md)
<!-- END GENERATED -->

Sign test on a median.

## Details

- `signTest(x, medianValue?)` counts the values above and below the median hypothesis (default 0), drops ties, and returns `{ statistic, pValue, nPos, nNeg }`, where `statistic` is `nPos` and `pValue` is the two-sided exact binomial tail.
- The exact binomial sum is direct up to 1000 values and switches to a log-space computation above.
- A `NaN` value or a `NaN` hypothesis gives `NaN` statistic and p-value, and leaves `nPos`/`nNeg` counted.
- An all-tie sample gives `statistic` 0 and `pValue` 1.

## Examples

### Basic Examples

```ts
signTest([1, -2, 3, 4, 5]); // => { statistic: 4, pValue: 0.375, nPos: 4, nNeg: 1 }
```

## See Also

[`runsTest`](runsTest.md) asks how the signs alternate; [`moodMedianTest`](../f-q/moodMedianTest.md) extends the median question to several groups.
