# Fit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/named-curve-fits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/named-curve-fits.ts)

**Surfaces:** functions export

**Usage**

```ts
Fit(data: SplineVectorInput | readonly (readonly number[])[], funs: readonly (string | ((...x: number[]) => number))[], vars: string | readonly string[] = 'x'): LinearCombinationFit
```

**See Also:** [`LeastSquaresFit`](../l-1/LeastSquaresFit.md) · [`confidence`](../c-1/confidence.md) · [`genfit`](../g-h/genfit.md) · [`lgsfit`](../l-1/lgsfit.md) · [`linfit`](../l-1/linfit.md) · [`lnfit`](../l-1/lnfit.md) · [`medfit`](../m/medfit.md) · [`multidfit`](../m/multidfit.md)
<!-- END GENERATED -->

Least-squares fit of a linear combination of basis functions (Wolfram `Fit`).

## Details

- `Fit(data, funs, vars?)` fits the model `sum c_k funs_k` to the data rows `[x1, x2, ..., y]` by linear least squares and returns the fitted function, callable with the values of the variables; a plain `y` vector implies `x = 1, 2, 3, ...`.
- The basis `funs` holds functions of the variables or formula strings (`'x^2'`, `'sin(x)'`); the names in strings come from `vars` (default `'x'`).
- The callable carries `coefficients` (`'BestFitParameters'`), `fitResiduals`, `predictedResponse` and `designMatrix`; a dependent basis still solves, with the smallest-norm coefficients.
- `LeastSquaresFit` is the matrix-form sibling and `confidence` reads parameter limits from the same fit.

## Examples

### Basic Examples

Fit a quadratic in one variable and evaluate it:

```ts
const f = Fit(
  [
    [0, 1],
    [1, 0],
    [3, 2],
    [5, 4],
  ],
  ['1', 'x', 'x^2']
);
f(4); // => 2.6683417085427146
f.coefficients; // => [0.6783919597989955, -0.2663316582914575, 0.1909547738693468]
```

## See Also

[`LeastSquaresFit`](../l-1/LeastSquaresFit.md) takes a design matrix directly, [`fitCurve`](fitCurve.md) fits named MATLAB models, and [`confidence`](../c-1/confidence.md) bounds the coefficients.
