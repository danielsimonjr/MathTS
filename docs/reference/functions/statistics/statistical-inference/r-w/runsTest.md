# runsTest

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/nonparametric-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/nonparametric-tests.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
runsTest(input: Vec | readonly boolean[] | VectorMatrix, opts?: { cutoff?: number; }): { runs: number; z: number; pValue: number; }
```

**See Also:** [`gTest`](../f-q/gTest.md) · [`jackknife`](../f-q/jackknife.md) · [`moodMedianTest`](../f-q/moodMedianTest.md) · [`powerDivergence`](../f-q/powerDivergence.md) · [`signTest`](signTest.md)
<!-- END GENERATED -->

Wald-Wolfowitz runs test on a sequence.

## Details

- `runsTest(x)` classifies the entries against `cutoff` (default: the median of the numeric values, values equal to it dropped), or uses them directly when they are booleans, then counts the runs and returns `{ runs, z, pValue }` with the two-sided normal-approximation p-value.
- `{ cutoff: number }` fixes the decision boundary instead of the median.
- A sequence with only one class gives `z` = `NaN` and `pValue` = `1`.

## Options

- `cutoff` - the numeric decision boundary (default: the median).

## Examples

### Basic Examples

```ts
runsTest([1, 0, 1, 0, 1, 0, 1], { cutoff: 0.5 }); // => { runs: 7, z: 2.1828206253269964, pValue: 0.02904902216194063 }
runsTest([true, false, true, false, true, true]); // => { runs: 5, z: 1.4142135623730951, pValue: 0.15729920705028522 }
```

## See Also

[`signTest`](signTest.md) tests the signs rather than the alternation; [`pacf`](../../statistical-models/p-r/pacf.md) reads autocorrelation out of a series.
