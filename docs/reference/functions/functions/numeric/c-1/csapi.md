# csapi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/cubic-splines.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/cubic-splines.ts)

**Surfaces:** functions export

**Usage**

```ts
csapi(x: SplineVectorInput, y: SplineVectorInput): PPForm
csapi(x: SplineVectorInput, y: SplineVectorInput, xq: number): number
csapi(x: SplineVectorInput, y: SplineVectorInput, xq: SplineVectorInput): number[]
csapi(x: readonly [SplineVectorInput, SplineVectorInput], y: readonly (readonly number[])[]): PPForm2D
csapi(x: readonly [SplineVectorInput, SplineVectorInput], y: readonly (readonly number[])[], xq: readonly [number, number] | readonly [SplineVectorInput, SplineVectorInput]): number | number[][]
csapi(x: SplineVectorInput | readonly [SplineVectorInput, SplineVectorInput], y: SplineVectorInput | readonly (readonly number[])[], xq?: | number | SplineVectorInput | readonly [number, number] | readonly [SplineVectorInput, SplineVectorInpu...
```

**See Also:** [`csape`](csape.md) · [`lspline`](../l-1/lspline.md) · [`pspline`](../p/pspline.md) · [`spline`](../s-2/spline.md)
<!-- END GENERATED -->

Cubic spline interpolant with not-a-knot end conditions (MATLAB `csapi`).

## Details

- `csapi(x, y)` returns the cubic spline through `(x, y)` as a `PPForm` piecewise-polynomial object with not-a-knot end conditions; `csapi(x, y, xq)` evaluates instead — a scalar query gives a number, a vector gives an array.
- The 2-D form interpolates gridded data: `csapi([xs, ys], z)` with `z[i][j] = f(xs[i], ys[j])` returns a 2-D `PPForm2D`, and `csapi([xs, ys], z, [xq, yq])` evaluates at one point (two numbers) or over a full crossed grid (two vectors).
- The engine is the same not-a-knot construction [`spline`](../s-2/spline.md) runs, packaged in the Curve Fitting Toolbox naming.

## Examples

### Basic Examples

Evaluate the interpolant of `y = x^2` at `0.5`:

```ts
csapi([0, 1, 2, 3], [0, 1, 4, 9], 0.5); // => 0.25
```

Interpolate, then evaluate through the returned piecewise form:

```ts
ppval(csapi([0, 1, 2, 3], [0, 1, 4, 9]), 0.5); // => 0.25
```

## See Also

[`csape`](csape.md) chooses end conditions, [`spline`](../s-2/spline.md) is the general builder, and [`csaps`](csaps.md) smooths rather than interpolates.
