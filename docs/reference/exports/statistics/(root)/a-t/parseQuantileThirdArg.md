# parseQuantileThirdArg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/quantile-numpy-methods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/quantile-numpy-methods.ts)

**Surfaces:** package root

**Usage**

```ts
parseQuantileThirdArg(third?: unknown, fourth?: string): ParsedQuantileOptions
```

**See Also:** [`assertNumpyQuantileMethod`](assertNumpyQuantileMethod.md) · [`assertQuantileParams`](assertQuantileParams.md) · [`blendNumber`](blendNumber.md) · [`harrellDavisQuantile`](harrellDavisQuantile.md) · [`orderStatistics`](orderStatistics.md) · [`quantileOfSorted`](quantileOfSorted.md) · [`quantileOfUnsorted`](quantileOfUnsorted.md) · [`quantilePlan`](quantilePlan.md)
<!-- END GENERATED -->

Normalizes the optional arguments after the probability of a `quantileSeq` call into one `{ sorted, mode, skipNaN, params }` object.

## Details

- Accepted forms: nothing (defaults), a boolean `sorted`, a `method` string, a Wolfram `params` array, an options object `{ method, params, sorted, skipNaN }` (the `skipna` spelling is accepted too), and a legacy `sorted, method` pair.
- `method` goes through [`assertNumpyQuantileMethod`](assertNumpyQuantileMethod.md) and `params` through [`assertQuantileParams`](assertQuantileParams.md), so a bad method or a bad shape throws with the message of the validator that saw it.
- `params` overrides `method` in the result: a call with both keeps `params`; `skipNaN` defaults to `false`, and `sorted` too.

## Examples

### Basic Examples

```ts
parseQuantileThirdArg(true); // => {"sorted":true,"mode":"linear","skipNaN":false}
parseQuantileThirdArg(true, 'lower'); // => {"sorted":true,"mode":"lower","skipNaN":false}
parseQuantileThirdArg('hazen'); // => {"sorted":false,"mode":"hazen","skipNaN":false}
parseQuantileThirdArg([
  [1, 0],
  [0, 1],
]); // => {"sorted":false,"mode":"linear","skipNaN":false,"params":[[1,0],[0,1]]}
parseQuantileThirdArg({ method: 'weibull', sorted: true, skipNaN: true }); // => {"sorted":true,"mode":"weibull","skipNaN":true,"params":undefined}
```

## See Also

The parsed object is what [`quantileOfSorted`](quantileOfSorted.md), [`quantileOfUnsorted`](quantileOfUnsorted.md) and [`quantilePlan`](quantilePlan.md) consume, through the validators [`assertNumpyQuantileMethod`](assertNumpyQuantileMethod.md) and [`assertQuantileParams`](assertQuantileParams.md).
