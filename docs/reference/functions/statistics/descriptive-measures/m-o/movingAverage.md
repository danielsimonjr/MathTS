# movingAverage

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/timeseries-basics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/timeseries-basics.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
movingAverage(x: Vec, w: number): number[]
movingAverage(a: VectorMatrix, w: number): OutputMatrix
```

**See Also:** [`acf`](../a-c/acf.md) · [`detrend`](../d-h/detrend.md) · [`ewma`](../d-h/ewma.md)
<!-- END GENERATED -->

Simple moving average over a trailing window (`movingAverage` parity).

## Details

- Returns the valid convolution of length `n − w + 1`, one value per full trailing window.
- `w` must be in `[1, n]`.

## Examples

### Basic Examples

```ts
movingAverage([1, 2, 3, 4, 5], 3); // => [2, 3, 4]
```

## See Also

[`movmean`](../m-o/movmean.md) returns one value per input position instead.
