# bezierCurve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/interpolation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/interpolation.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bezierCurve(controlPointsInput: NativeMatrixInput<number[][]>, t: f64): number[]
```

**See Also:** [`bspline`](../b-2/bspline.md) · [`cspline`](../c-4/cspline.md) · [`griddata`](../g/griddata.md) · [`interpolate`](../i-1/interpolate.md) · [`loess`](../l-3/loess.md) · [`pchip`](../p-1/pchip.md) · [`rbfInterpolate`](../r-1/rbfInterpolate.md)
<!-- END GENERATED -->

Evaluate a Bezier curve through its control points at parameter `t`.

## Details

- `points` — Control-point rows.
- `numSamples` — Sample count.

## Examples

### Basic Examples

```ts
bezierCurve(
  [
    [0, 0],
    [1, 1],
  ],
  0.5
); // => [0.5, 0.5]
```

## See Also

[[`bspline`](../b-2/bspline.md)](../b-2/bspline.md) generalizes to B-splines.
