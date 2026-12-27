# derivativeNumeric

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/differentiation/derivative-numeric.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/differentiation/derivative-numeric.ts)

**Surfaces:** functions export

**Usage**

```ts
derivativeNumeric(f: (x: number) => number, x: number, order?: number, options?: Omit<RiddersDerivativeOptions, 'order'>): number
derivativeNumeric(f: (x: never) => unknown, x: NumericOrUnit, order?: number, options?: Omit<RiddersDerivativeOptions, 'order'>): NumericOrUnit
derivativeNumeric(f: (x: never) => unknown, x: NumericOrUnit, order: number = 1, options: Omit<RiddersDerivativeOptions, 'order'> = {}): NumericOrUnit
```

<!-- END GENERATED -->

Classical numerical derivative of a scalar function.

## Details

- `derivativeNumeric(f, x, order?)` returns the `order`-th derivative of `f` at `x` (default `1`), estimated with adaptive central-difference stencils.
- Higher orders are supported and lose accuracy in a controlled way; the function name marks the difference from the analytic `differentiate` family.

## Examples

### Basic Examples

```ts
derivativeNumeric(Math.sin, 0.5); // => 0.8775825618903683
Math.cos(0.5); // => 0.8775825618903728
```

Second derivative of `sin`, which is `-sin`:

```ts
derivativeNumeric(Math.sin, 0.5, 2); // => -0.4794255386041532
```

## See Also

[`differentiate`](differentiate.md) is the adaptive Fornberg version with error estimates.
