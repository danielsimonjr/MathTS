# watsonUSquareTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/edf-and-gof-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/edf-and-gof-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
watsonUSquareTest(sample1: Vec | VectorMatrix, cdfOrSample2?: CdfSpec | Vec | VectorMatrix): { statistic: number; pValue: number; }
```

**See Also:** [`andersonKsamp`](../a-e/andersonKsamp.md) · [`cramerVonMises`](../a-e/cramerVonMises.md) · [`cramerVonMises2Samp`](../a-e/cramerVonMises2Samp.md) · [`eppsSingleton2Samp`](../a-e/eppsSingleton2Samp.md) · [`kuiperTest`](../f-q/kuiperTest.md)
<!-- END GENERATED -->

Watson's U-squared test of fit.

## Details

- `watsonUSquareTest(sample, cdfOrSample2?)` computes the mean-square of the step differences `d_k` at the pooled (one-sample: fitted) order statistics, with the mean-squared shift removed, against a CDF spec (default `'norm'`) or a second sample.
- Both forms return `{ statistic, pValue }`; the one-sample form needs at least two observations, the two-sample form needs at least two per side, and `NaN` inputs return `NaN` entries.

## Examples

### Basic Examples

```ts
const r = watsonUSquareTest([1, 2, 3, 4, 5]);
[Math.round(r.statistic * 1e12) / 1e12, Math.round(r.pValue * 1e12) / 1e12];
// => [0.299663954738, 0.005396621269]
watsonUSquareTest([1, 2, 3], [1, 2, 3]).statistic; // => 0.041666666667
```

## See Also

[`kuiperTest`](../f-q/kuiperTest.md) and [`cramerVonMises`](../a-e/cramerVonMises.md) are the other EDF statistics of the same file.
