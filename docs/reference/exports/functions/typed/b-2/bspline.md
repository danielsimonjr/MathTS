# bspline

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/interpolation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/interpolation.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bspline(controlPointsInput: NativeMatrixInput<number[][]>, degree: i32, t: f64): number[]
```

**See Also:** [`bezierCurve`](../b-1/bezierCurve.md) · [`cspline`](../c-4/cspline.md) · [`griddata`](../g/griddata.md) · [`interpolate`](../i-1/interpolate.md) · [`loess`](../l-3/loess.md) · [`pchip`](../p-1/pchip.md) · [`rbfInterpolate`](../r-1/rbfInterpolate.md)
<!-- END GENERATED -->

Evaluate a B-spline at a parameter value over more control points than the degree.

## Details

- `points` — Control points; more points than the degree are required.
- [`degree`](../d-1/degree.md) — Spline degree.
- `t` — Parameter value.

## Examples

### Basic Examples

```ts
bspline(
  [
    [0, 1],
    [1, 2],
    [2, 3],
    [3, 4],
  ],
  2,
  0.5
); // => [1.5, 2.5]
```

## See Also

[`bezierCurve`](../b-1/bezierCurve.md) is the degree-full special case.
