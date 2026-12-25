# andersonKsamp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/edf-and-gof-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/edf-and-gof-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
andersonKsamp(samplesInput: NativeMatrixInput<readonly Vec[]>, opts?: AndersonKsampOptions): AndersonKsampResult
```

**See Also:** [`cramerVonMises`](cramerVonMises.md) · [`cramerVonMises2Samp`](cramerVonMises2Samp.md) · [`eppsSingleton2Samp`](eppsSingleton2Samp.md) · [`kuiperTest`](../f-q/kuiperTest.md) · [`watsonUSquareTest`](../r-w/watsonUSquareTest.md)
<!-- END GENERATED -->

k-sample Anderson-Darling test for equal distributions.

## Details

- `andersonKsamp(samples, opts?)` accepts at least two samples (rows) and computes the k-sample Anderson-Darling `A^2_{kN}` statistic with the `midrank` variant by default (`opts.midrank`, or `opts.variant` `'midrank'`, `'right'` or `'continuous'`).
- The result is `{ statistic, criticalValues, pValue, significanceLevel }`: the standardized statistic, the critical values at 25%..0.1%, the asymptotic p-value and the level it is measured at.
- An empty sample or fewer than one distinct pooled observation throws; `NaN` inputs return `NaN` entries.

## Examples

### Basic Examples

```ts
const r = andersonKsamp([
  [1, 2, 3, 4],
  [10, 11, 12, 13],
]);
[Math.round(r.statistic * 1e12) / 1e12, Math.round(r.significanceLevel * 1e12) / 1e12];
// => [3.6866058780406803, 0.010595002929560345]
```

## See Also

[`cramerVonMises2Samp`](cramerVonMises2Samp.md) is the two-sample EDF test of the same family.
