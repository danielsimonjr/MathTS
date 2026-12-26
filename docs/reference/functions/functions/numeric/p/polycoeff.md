# polycoeff

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/polynomial-regression.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/polynomial-regression.ts)

**Surfaces:** functions export

**Usage**

```ts
polycoeff(X: PredictorInput, Y: SplineVectorInput, terms: PolynomialTerms): [string, number][]
```

**See Also:** [`polyfitc`](polyfitc.md) · [`polyfitstat`](polyfitstat.md)
<!-- END GENERATED -->

Coefficients of a multivariate polynomial regression (Mathcad `polycoeff`).

## Details

- `polycoeff(X, Y, terms)` fits the polynomial named by `terms` — a degree, a term text like `'A B'`, or an exponent matrix — to the design rows `X` and returns one `[term label, coefficient]` row per term.
- The variable labels follow the columns of `X`; the fit is ordinary least squares on the monomial basis.

## Examples

### Basic Examples

Fit and name the plane `1 + 2A + 3B`:

```ts
polycoeff(
  [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ],
  [1, 3, 4, 6],
  'A B'
);
// => [['1', 1], ['A', 1.9999999999999991], ['B', 3.000000000000001]]
```

## See Also

[`polyfitc`](polyfitc.md) adds the inference rows, and [`polyfitstat`](polyfitstat.md) the full report.
