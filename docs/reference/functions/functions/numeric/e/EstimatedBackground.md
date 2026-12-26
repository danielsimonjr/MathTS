# EstimatedBackground

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/surfaces-and-smoothing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/surfaces-and-smoothing.ts)

**Surfaces:** functions export

**Usage**

```ts
EstimatedBackground(data: SplineVectorInput, scale?: number, options: EstimatedBackgroundOptions = {}): number[]
```

**See Also:** [`datastats`](../d/datastats.md) · [`franke`](../f-2/franke.md) · [`smooth`](../s-2/smooth.md)
<!-- END GENERATED -->

Smooth underlying background of a 1-D signal (Mathematica `EstimatedBackground`).

## Details

- `EstimatedBackground(data, scale?, options?)` strips positive peaks of half-width up to `scale` samples (default `max(2, floor(data.length / 10))`) and returns the background as a vector the length of `data`.
- The default method is decreasing-window SNIP clipping (Morhac 1997), which preserves smooth polynomial baselines; `{ method: 'als' }` switches to asymmetric least squares (Eilers & Boelens 2005) with its `lambda` and `asymmetry` weights, and `lls` selects the log-log-squares variant.
- The data must be a finite 1-D vector and `scale` a positive integer-like sample count.

## Examples

### Basic Examples

A single spike collapses onto the flat baseline:

```ts
EstimatedBackground([1, 1, 1, 10, 1, 1, 1], 2); // => [1, 1, 1, 1, 1, 1, 1]
```

The ALS estimate rides slightly above the baseline near the spike:

```ts
EstimatedBackground([1, 1, 1, 10, 1, 1, 1], 2, { method: 'als' }).map((v) => +v.toFixed(9)); // => [1.01512505, 1.015126098, 1.015126996, 1.015127446, 1.015126996, 1.015126098, 1.01512505]
```

## See Also

[`csaps`](../c-1/csaps.md) smooths without peak asymmetry, and [`pspline`](../p/pspline.md) fits the smoother that ALS approximates.
