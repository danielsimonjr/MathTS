# cramerVonMises

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/edf-and-gof-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/edf-and-gof-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
cramerVonMises(sample: Vec | VectorMatrix, cdfSpec?: CdfSpec): { statistic: number; pValue: number; }
```

**See Also:** [`andersonKsamp`](andersonKsamp.md) · [`cramerVonMises2Samp`](cramerVonMises2Samp.md) · [`eppsSingleton2Samp`](eppsSingleton2Samp.md) · [`kuiperTest`](../f-q/kuiperTest.md) · [`watsonUSquareTest`](../r-w/watsonUSquareTest.md)
<!-- END GENERATED -->

One-sample Cramer-von Mises goodness-of-fit test.

## Details

- `cramerVonMises(sample, cdfSpec?)` computes `T = 1 / (12n) + sum(( (2i - 1) / (2n) - F(x_(i)) )^2)` for the sorted sample against the reference CDF `F` (default the standard normal; `'norm'`, `'uniform'`, `'expon'`, a distribution object, or a function), and reads the finite-sample p-value of Csorgo and Faraway (1996).
- The result is `{ statistic, pValue }`; an empty sample throws and `NaN` inputs return `NaN` entries.

## Examples

### Basic Examples

```ts
const r = cramerVonMises([1, 2, 3, 4, 5]);
[Math.round(r.statistic * 1e12) / 1e12, Math.round(r.pValue * 1e12) / 1e12];
// => [1.373558948087, 0]
```

## See Also

[`cramerVonMises2Samp`](cramerVonMises2Samp.md) is the two-sample form, and [`kuiperTest`](../f-q/kuiperTest.md) the circular variant.
