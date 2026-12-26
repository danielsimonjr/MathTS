# assertQuantileParams

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/quantile-numpy-methods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/quantile-numpy-methods.ts)

**Surfaces:** package root

**Usage**

```ts
assertQuantileParams(raw: unknown): QuantileParams
```

**See Also:** [`assertNumpyQuantileMethod`](assertNumpyQuantileMethod.md) · [`blendNumber`](blendNumber.md) · [`harrellDavisQuantile`](harrellDavisQuantile.md) · [`orderStatistics`](orderStatistics.md) · [`parseQuantileThirdArg`](parseQuantileThirdArg.md) · [`quantileOfSorted`](quantileOfSorted.md) · [`quantileOfUnsorted`](quantileOfUnsorted.md) · [`quantilePlan`](quantilePlan.md)
<!-- END GENERATED -->

Validates a Wolfram 4-parameter quantile specification `[[a, b], [c, d]]` and returns it as a `QuantileParams`.

## Details

- The shape must be a 2-element array whose two entries are themselves 2-element arrays; anything else throws `Quantile parameters must be a 2x2 numeric array [[a, b], [c, d]]`.
- All four numbers `a`, `b`, `c` and `d` must be finite; a `TypeError` names the bad shape, a `RangeError` names the bad values with `Quantile parameters [[a, b], [c, d]] must be finite numbers`.
- The validated object goes to [`quantilePlanFromParams`](quantilePlanFromParams.md) (or to a `quantileSeq` `params` option), where `[[1, 0], [0, 1]]` is the linear interpolation of NumPy.

## Examples

### Basic Examples

```ts
assertQuantileParams([
  [1, 0],
  [0, 1],
]); // => [[1,0],[0,1]]
```

## See Also

[`quantilePlanFromParams`](quantilePlanFromParams.md) plans the rule these parameters define, and [`parseQuantileThirdArg`](parseQuantileThirdArg.md) validates a [`quantileSeq`](../../api-bindings/b-s/quantileSeq.md) `params` argument with it.
