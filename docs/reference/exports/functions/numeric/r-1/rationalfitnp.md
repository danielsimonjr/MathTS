# rationalfitnp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/rational-regression.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/rational-regression.ts)

**Surfaces:** functions export

**Usage**

```ts
rationalfitnp(vx: SplineVectorInput, vy: SplineVectorInput, conf = 0.95, m?: number, n?: number, options: RationalFitOptions = {}): CoefficientRow[]
```

**See Also:** [`rationalfit`](rationalfit.md)
<!-- END GENERATED -->

Rational-model fit with numerical polish (Mathcad `rationalfitnp`).

## Details

- `rationalfitnp(vx, vy, conf, m, n, options?)` shares the rational-model interface of [`rationalfit`](rationalfit.md) and refits the coefficients by a Newton-type polish of the least-squares solution, which stabilizes the estimates when the denominator runs near an included point.
- The parameter rows `[value, lower, upper]` and the option fields match `rationalfit`.

## Examples

### Basic Examples

```ts
rationalfitnp([0, 1, 2, 3], [1, 1.5, 1.8, 2], 0.95, 1, 1).map((row) => row[0]); // => [1, 1, 0.33333333333333337]
```

## See Also

[`rationalfit`](rationalfit.md) is the base fit, and [`rationalint`](rationalint.md) integrates the result.
