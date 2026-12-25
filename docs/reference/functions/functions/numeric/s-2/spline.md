# spline

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/cubic-splines.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/cubic-splines.ts)

**Surfaces:** functions export

**Usage**

```ts
spline(x: SplineVectorInput, y: SplineVectorInput): PPForm
spline(x: SplineVectorInput, y: SplineVectorInput, xq: number): number
spline(x: SplineVectorInput, y: SplineVectorInput, xq: SplineVectorInput): number[]
spline(x: SplineVectorInput, y: SplineVectorInput, xq?: number | SplineVectorInput): PPForm | number | number[]
```

**See Also:** [`csape`](../c-1/csape.md) · [`csapi`](../c-1/csapi.md) · [`lspline`](../l-1/lspline.md) · [`pspline`](../p/pspline.md)
<!-- END GENERATED -->

The not-a-knot cubic spline construction (MATLAB `spline`).

## Details

- `spline(x, y, xq?)` builds the not-a-knot interpolating spline of the data as a `pp` form; a third argument evaluates at once, with the MATLAB end-value convention `y(1) = [a, b]` naming clamped end slopes.
- `csapi` packages the same construction under the Curve Fitting Toolbox name.

## Examples

### Basic Examples

Build and evaluate through the form:

```ts
spline([0, 1, 2, 3], [0, 1, 4, 9]).form; // => 'pp'
ppval(spline([0, 1, 2, 3], [0, 1, 4, 9]), 0.5); // => 0.25
```

## See Also

`csapi` and `csape` vary the end conditions, [`ppval`](../p/ppval.md) evaluates, and `makima` keeps shape instead.
