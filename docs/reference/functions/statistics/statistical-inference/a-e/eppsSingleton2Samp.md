# eppsSingleton2Samp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/edf-and-gof-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/edf-and-gof-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
eppsSingleton2Samp(x: Vec | VectorMatrix, y: Vec | VectorMatrix, opts?: EppsSingletonOptions): { statistic: number; pValue: number; }
```

**See Also:** [`andersonKsamp`](andersonKsamp.md) · [`cramerVonMises`](cramerVonMises.md) · [`cramerVonMises2Samp`](cramerVonMises2Samp.md) · [`kuiperTest`](../f-q/kuiperTest.md) · [`watsonUSquareTest`](../r-w/watsonUSquareTest.md)
<!-- END GENERATED -->

Epps-Singleton two-sample test on the empirical characteristic function.

## Details

- `eppsSingleton2Samp(x, y, opts?)` matches `scipy.stats.epps_singleton_2samp`: it compares the empirical characteristic functions of the two samples at the frequencies `opts.t` (default `[0.4, 0.8]`, scaled by the pooled IQR) and reads the chi-squared`(2J)` p-value, where `J` is the number of frequencies.
- Each sample needs at least `5` observations; `NaN` or infinite inputs, or a degenerate pooled IQR, return `NaN` entries instead of throwing.

## Examples

### Basic Examples

```ts
const r = eppsSingleton2Samp([1, 2, 3, 4, 5], [6, 7, 8, 9, 10]);
[Math.round(r.statistic * 1e12) / 1e12, Math.round(r.pValue * 1e12) / 1e12];
// => [27.52572124753, 0.00001556095]
```

## See Also

[`cramerVonMises2Samp`](cramerVonMises2Samp.md) is the EDF-based two-sample test of the same file.
