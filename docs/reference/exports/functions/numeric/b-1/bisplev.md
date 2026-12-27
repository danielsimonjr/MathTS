# bisplev

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/bivariate-splines.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/bivariate-splines.ts)

**Surfaces:** functions export

**Usage**

```ts
bisplev(x: number, y: number, tck: BivariateTckInput, dx?: number, dy?: number): number
bisplev(x: number, y: SplineVectorInput, tck: BivariateTckInput, dx?: number, dy?: number): number[]
bisplev(x: SplineVectorInput, y: number, tck: BivariateTckInput, dx?: number, dy?: number): number[]
bisplev(x: SplineVectorInput, y: SplineVectorInput, tck: BivariateTckInput, dx?: number, dy?: number): number[][]
bisplev(x: number | SplineVectorInput, y: number | SplineVectorInput, tck: BivariateTckInput, dx = 0, dy = 0): number | number[] | number[][]
```

**See Also:** [`Bicubic2D`](Bicubic2D.md) · [`bisplrep`](bisplrep.md)
<!-- END GENERATED -->

Evaluate a FITPACK-style bivariate B-spline (the fit of [`bisplrep`](bisplrep.md)).

## Details

- `bisplev(x, y, tck)` evaluates the spline at `(x, y)`; `tck` is the `{ tx, ty, c, kx, ky }` tuple of [`bisplrep`](bisplrep.md), a 5-element array `[tx, ty, c, kx, ky]`, or a spline object such as the one [`Bicubic2D`](Bicubic2D.md) returns.
- Scalar `x` and `y` give one number; one vector gives an array over the vector axis; two vectors give the 2-D grid `out[i][j] = spl(x[i], y[j])`.
- `dx` and `dy` (default `0`) select the derivative order in each variable; evaluation is extrapolated outside the knot range.

## Examples

### Basic Examples

Evaluate the fit of the bilinear surface `z = x + y`:

```ts
const tck = bisplrep(
  [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3],
  [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3],
  [1, 2, 3, 4, 2, 3, 4, 5, 3, 4, 5, 6, 4, 5, 6, 7],
  { s: 0 }
);
bisplev(0.5, 0.5, tck); // => 2.0000000000000004
```

Derivatives: the bilinear surface has value `1` and both first derivatives `1`:

```ts
const tck = bisplrep(
  [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3],
  [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3],
  [1, 2, 3, 4, 2, 3, 4, 5, 3, 4, 5, 6, 4, 5, 6, 7],
  { s: 0 }
);
bisplev(0.5, 0.5, tck, 1, 0); // => 1
bisplev(0.5, 0.5, tck, 0, 1); // => 1
```

A vector `x` with scalar `y` gives one value per `x`:

```ts
const tck = bisplrep(
  [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3],
  [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3],
  [1, 2, 3, 4, 2, 3, 4, 5, 3, 4, 5, 6, 4, 5, 6, 7],
  { s: 0 }
);
bisplev([0.5, 1.5], 0.5, tck); // => [2, 3]
```

## See Also

[`bisplrep`](bisplrep.md) builds the tuple it evaluates, and [`Bicubic2D`](Bicubic2D.md) gives a rectangular-grid bicubic fit with the same object evaluation.
