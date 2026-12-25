# andersonDarlingTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/tests-of-significance/normality.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/tests-of-significance/normality.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
andersonDarlingTest(dataInput: ScientificVector, optsOrDist?: AndersonDarlingOptions | AndersonDarlingDist): AndersonDarlingResult
```

**See Also:** [`dagostinoTest`](dagostinoTest.md) · [`kurtosistest`](kurtosistest.md) · [`skewtest`](../s-t/skewtest.md)
<!-- END GENERATED -->

Anderson-Darling goodness-of-fit test of the named family.

## Details

- `andersonDarlingTest(x)` is the normality form with the D'Agostino-Stephens p-value (at least 8 observations); `andersonDarlingTest(x, { dist })` adds the SciPy `criticalValues` and `significanceLevel` for 'norm', 'expon', 'logistic', the 'gumbel' forms or 'weibull_min'.

## Examples

### Basic Examples

```ts
andersonDarlingTest([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); // => { statistic: 0.14110924785979506, pValue: 0.9566579384676879 }
```

## See Also

[`lillietest`](../../matlab-inference/k-z/lillietest.md) and [`jbtest`](../../matlab-procedures/a-t/jbtest.md) are the other normality tables; [`dagostinoTest`](dagostinoTest.md) sums the shape z-scores.
