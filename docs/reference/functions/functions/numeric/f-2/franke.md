# franke

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/surfaces-and-smoothing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/surfaces-and-smoothing.ts)

**Surfaces:** functions export

**Usage**

```ts
franke(x: number, y: number): number
franke(x: SplineVectorInput, y: SplineVectorInput): number[]
franke(x: readonly (readonly number[])[], y: readonly (readonly number[])[]): number[][]
franke(x: number | SplineVectorInput | readonly (readonly number[])[], y: number | SplineVectorInput | readonly (readonly number[])[]): number | number[] | number[][]
```

**See Also:** [`EstimatedBackground`](../e/EstimatedBackground.md) · [`datastats`](../d/datastats.md) · [`smooth`](../s-2/smooth.md)
<!-- END GENERATED -->

The Franke bivariate test function.

## Details

- `franke(x, y)` evaluates Frank's 1979 two-gaussian-and-two-edge blending function on the unit square, the standard surface for testing 2-D interpolation and fitting.
- Values stay in about `[0, 1.2]` for inputs in `[0, 1]`; outside the square the formula extends smoothly.

## Examples

### Basic Examples

At the center of the square:

```ts
franke(0.5, 0.5); // => 0.3257620892806842
```

## See Also

[`griddatan`](../g-h/griddatan.md) and [`Bicubic2D`](../b-1/Bicubic2D.md) interpolate scattered and gridded surfaces such as this one.
