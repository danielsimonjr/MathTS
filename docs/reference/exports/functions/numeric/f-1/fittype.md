# fittype

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/fit-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/fit-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
fittype(model: string | FitFunction | readonly string[], options: FittypeOptions = {}): FitType
```

**See Also:** [`cfit`](../c-1/cfit.md) · [`confint`](../c-1/confint.md) · [`fitCurve`](fitCurve.md) · [`fitSurface`](fitSurface.md) · [`predint`](../p/predint.md) · [`sfit`](../s-1/sfit.md)
<!-- END GENERATED -->

Fit model type (MATLAB `fittype`).

## Details

- `fittype(value)` normalizes a model spec into a `FitType` record: a library string carries its formula and coefficient names (`'poly2'` becomes `p1 x^2 + p2 x + p3`), and a custom spec carries basis functions and problem parameters.
- The record declares `independent` and `dependent` variable names, whether the model is `linear` in its coefficients, and the `parts` the solver evaluates.
- [`fitCurve`](fitCurve.md) and [`fitSurface`](fitSurface.md) accept the record in place of the string, and `cfit` builds an object from one plus coefficient values.

## Examples

### Basic Examples

A library type carries its formula:

```ts
fittype('poly2').formula; // => 'p1*x^2 + p2*x + p3'
fittype('poly2').coefficients; // => ['p1', 'p2', 'p3']
```

## See Also

[`fitCurve`](fitCurve.md) fits the type to data, [`cfit`](../c-1/cfit.md) instantiates it at given coefficients, and [`sfit`](../s-1/sfit.md) is the surface object class.
