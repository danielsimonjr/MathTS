# polyfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/polyfit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/polyfit.ts)

**Surfaces:** functions export

**Usage**

```ts
polyfit(x: readonly number[] | Float64Array, y: readonly number[] | Float64Array, deg: number): number[]
polyfit(x: RealVectorInput, y: RealVectorInput, deg: number, options: PolyFitOptions & ({ full: true; } | { cov: true | "unscaled"; } | { normalize: true; })): PolyFitResult
polyfit(x: readonly (readonly number[])[], y: readonly number[] | Float64Array, terms: PolynomialTerms): PolynomialRegressionFunction
polyfit(x: readonly number[] | Float64Array, y: readonly number[] | Float64Array, terms: string | readonly (readonly number[])[]): PolynomialRegressionFunction
polyfit(x: RealVectorInput, y: RealVectorInput, deg: number, options?: PolyFitOptions): number[] | OutputMatrix | PolyFitResult
polyfit(x: NumericOrUnitVector, y: NumericOrUnitVector, deg: number): NumericOrUnit[]
polyfit(x: NumericOrUnitVector, y: NumericOrUnitVector, deg: number, options: UnitPolyFitOptions & ({ full: true; } | { cov: true | "unscaled"; } | { normalize: true; })): UnitPolyFitResult
polyfit(x: NumericOrUnitVector, y: NumericOrUnitVector, deg: number, options?: UnitPolyFitOptions): NumericOrUnit[] | UnitPolyFitResult
```

<!-- END GENERATED -->

Fit a polynomial by least squares.

## Details

- `polyfit(x, y, degree)` fits the paired samples `(x[i], y[i])`. The default coefficient order begins with the constant term. For a line the result is `[intercept, slope]`.
- Use `{ order: 'descending' }` for the highest-power-first order used by MATLAB and NumPy’s `polyfit`.

## Examples

### Basic Examples

```ts
polyfit([0, 1, 2], [1, 3, 5], 1); // => [1, 2]
```

### Options

```ts
polyfit([0, 1, 2], [1, 3, 5], 1, { order: 'descending' }); // => [2, 1]
```

## See Also

[`polyFit`](polyFit.md) also accepts a coefficient order.
