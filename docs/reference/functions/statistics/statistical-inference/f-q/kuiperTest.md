# kuiperTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/edf-and-gof-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/edf-and-gof-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
kuiperTest(sample1: Vec | VectorMatrix, cdfOrSample2?: CdfSpec | Vec | VectorMatrix): { statistic: number; pValue: number; }
```

**See Also:** [`andersonKsamp`](../a-e/andersonKsamp.md) · [`cramerVonMises`](../a-e/cramerVonMises.md) · [`cramerVonMises2Samp`](../a-e/cramerVonMises2Samp.md) · [`eppsSingleton2Samp`](../a-e/eppsSingleton2Samp.md) · [`watsonUSquareTest`](../r-w/watsonUSquareTest.md)
<!-- END GENERATED -->

Kuiper's test of fit (the circular variant of Kolmogorov-Smirnov).

## Details

- `kuiperTest(sample, cdfOrSample2?)` with a CDF spec (default `'norm'`, or `'uniform'`, `'expon'`, a distribution object or a function) computes the one-sample statistic `V = D+ + D-` and the Stephens-modified asymptotic p-value.
- With a second sample the two-sample form is used: cumulative-difference extrema over the pooled order statistics. Both forms return `{ statistic, pValue }`; an empty sample throws and `NaN` inputs return `NaN` entries.
- `V` is invariant under cyclic shifts, which is why the test fits circular data.

## Examples

### Basic Examples

```ts
const r = kuiperTest([1, 2, 3, 4, 5]);
[Math.round(r.statistic * 1e10) / 1e10, Math.round(r.pValue * 1e10) / 1e10];
// => [0.8413450327, 0.0048443119]
kuiperTest([1, 2, 3], [1, 2, 3]); // => { statistic: 0, pValue: 1 }
```

## See Also

[`watsonUSquareTest`](../r-w/watsonUSquareTest.md) is the other EDF statistic of the file.
