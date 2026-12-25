# makima

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/shape-preserving.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/shape-preserving.ts)

**Surfaces:** functions export

**Usage**

```ts
makima(x: SplineVectorInput, y: SplineVectorInput): PPForm
makima(x: SplineVectorInput, y: SplineVectorInput, xq: number): number
makima(x: SplineVectorInput, y: SplineVectorInput, xq: SplineVectorInput): number[]
makima(x: SplineVectorInput, y: SplineVectorInput, xq?: number | SplineVectorInput): PPForm | number | number[]
```

<!-- END GENERATED -->

Modified Akima interpolation.

## Details

- `makima(vx, vy, x)` evaluates the modified-Akima curve through the samples at the queries: a shape-preserving spline whose weights include a fifth-neighbor correction, damping the overshoot of the plain Akima method.
- A scalar query returns a number, a vector a list; the MATLAB `'makima'` method of `interp1` uses this construction.

## Examples

### Basic Examples

Between sample points the curve stays near the data:

```ts
makima([0, 1, 2, 3], [0, 1, 4, 9], [0.5, 2.5]); // => [0.3125, 6.239583333333333]
```

## See Also

[`interp1`](../i/interp1.md) exposes it as one method, `pchip` is the cousin without the fifth-neighbor correction, and `spline` over-smooths by comparison.
