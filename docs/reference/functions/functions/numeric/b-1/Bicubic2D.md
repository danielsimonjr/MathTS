# Bicubic2D

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/bivariate-splines.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/bivariate-splines.ts)

**Surfaces:** functions export

**Usage**

```ts
Bicubic2D(vx: SplineVectorInput, vy: SplineVectorInput, M: readonly (readonly number[])[]): RectBivariateSpline
Bicubic2D(vx: SplineVectorInput, vy: SplineVectorInput, M: readonly (readonly number[])[], x: number, y: number): number
Bicubic2D(vx: SplineVectorInput, vy: SplineVectorInput, M: readonly (readonly number[])[], x: SplineVectorInput, y: SplineVectorInput): number[]
Bicubic2D(vx: SplineVectorInput, vy: SplineVectorInput, M: readonly (readonly number[])[], x?: number | SplineVectorInput, y?: number | SplineVectorInput): RectBivariateSpline | number | number[]
```

**See Also:** [`bisplev`](bisplev.md) · [`bisplrep`](bisplrep.md)
<!-- END GENERATED -->

Mathcad-style 2-D bicubic spline interpolation on a rectangular grid.

## Details

- `Bicubic2D(vx, vy, M)` fits a `C^2` tensor-product bicubic spline to the grid values `M[i][j] = f(vx[i], vy[j])` and returns a reusable evaluator object for it.
- `Bicubic2D(vx, vy, M, x, y)` also evaluates at once: a scalar `(x, y)` gives one number, paired `(x, y)` vectors give one value per pair, and a `RectBivariateSpline` object comes back without the extra arguments.
- The not-a-knot cubic runs along each axis, clamped to the available degree when a grid axis holds only 2 or 3 points.
- `vx` and `vy` must be strictly increasing and hold at least 2 values, and `M` must be a `[vx.length, vy.length]` matrix.

## Examples

### Basic Examples

A linear surface `f(x, y) = x + y` interpolates exactly:

```ts
Bicubic2D(
  [0, 1, 2],
  [0, 1, 2],
  [
    [0, 1, 2],
    [1, 2, 3],
    [2, 3, 4],
  ],
  1.5,
  1.5
); // => 3
```

The two-call form returns an evaluator; evaluate with `evaluate`:

```ts
const spl = Bicubic2D(
  [0, 1, 2],
  [0, 1, 2],
  [
    [0, 1, 2],
    [1, 2, 3],
    [2, 3, 4],
  ]
);
spl.evaluate(1.5, 1); // => 2.5
```

## See Also

[`bisplev`](bisplev.md) evaluates a FITPACK-style scattered fit, [`spapi`](../s-2/spapi.md) interpolates a 1-D spline, and [`interpn`](../i/interpn.md) interpolates on N-D grids.
