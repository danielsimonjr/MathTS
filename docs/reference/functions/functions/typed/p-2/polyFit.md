# polyFit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/interpolation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/interpolation.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
polyFit(xs: RealVectorInput, ys: RealVectorInput, degree: number, options: PolyFitOptions & ({ full: true; } | { cov: true | "unscaled"; } | { normalize: true; })): PolyFitResult
polyFit(xs: RealVectorInput, ys: RealVectorInput, degree: number, options: PolyFitOptions): number[] | OutputMatrix | PolyFitResult
polyFit(xs: NumericOrUnitVector, ys: NumericOrUnitVector, degree: number, options: UnitPolyFitOptions & ({ full: true; } | { cov: true | "unscaled"; } | { normalize: true; })): UnitPolyFitResult
polyFit(xs: NumericOrUnitVector, ys: NumericOrUnitVector, degree: number, options: UnitPolyFitOptions): NumericOrUnit[] | UnitPolyFitResult
polyFit(a: number[], b: number[], degree: number): number[]
polyFit(a: VectorMatrix, b: number[] | VectorMatrix, degree: number): OutputMatrix
polyFit(a: number[], b: VectorMatrix, degree: number): OutputMatrix
polyFit(xs: NumericOrUnitVector, ys: NumericOrUnitVector, degree: number): NumericOrUnit[]
polyFit(xs: unknown, ys: unknown, degree: number, options: Record<string, unknown>): unknown
```

**See Also:** [`chebyshevFit`](../c-2/chebyshevFit.md) · [`cubicSpline`](../c-4/cubicSpline.md) · [`hermiteInterp`](../h-2/hermiteInterp.md) · [`lagrangeInterp`](../l-1/lagrangeInterp.md) · [`legendreFit`](../l-2/legendreFit.md) · [`linearInterp`](../l-3/linearInterp.md) · [`newtonInterp`](../n-1/newtonInterp.md) · [`pchipInterp`](../p-1/pchipInterp.md)
<!-- END GENERATED -->

Fit a polynomial by least squares.

## Details

- `polyFit(x, y, degree)` fits the paired samples `(x[i], y[i])`. The default coefficient order begins with the constant term. For a line the result is `[intercept, slope]`.
- Use `{ order: 'descending' }` for the highest-power-first order used by MATLAB and NumPy’s `polyfit`.

## Examples

### Basic Examples

```ts
polyFit([0, 1, 2], [1, 3, 5], 1); // => [1, 2]
```

### Options

```ts
polyFit([0, 1, 2], [1, 3, 5], 1, { order: 'descending' }); // => [2, 1]
```

## See Also

[`polyfit`](polyfit-2.md) also accepts a coefficient order.
