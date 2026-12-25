# LaplaceTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/laplace-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/laplace-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
LaplaceTransform(expr: string, t: string, s: string): string
```

**See Also:** [`BilateralLaplaceTransform`](../b/BilateralLaplaceTransform.md) · [`InverseBilateralLaplaceTransform`](../i-1/InverseBilateralLaplaceTransform.md) · [`InverseLaplaceTransform`](../i-1/InverseLaplaceTransform.md) · [`ilaplace`](../i-1/ilaplace.md)
<!-- END GENERATED -->

The one-sided Laplace transform.

## Details

- `LaplaceTransform(expr, t, s)` computes `integral from 0 to infinity of f(t)*exp(-s*t) dt` as an expression in `s`.
- The rules cover polynomials, exponentials, sines and cosines with parameters, hyperbolic functions, step and impulse functions, and rational functions.
- Throws NoClosedFormError when no rule applies.

## Examples

### Basic Examples

```ts
LaplaceTransform('exp(-2*t)', 't', 's'); // => '1/(s + 2)'
LaplaceTransform('cos(k*t)', 't', 's'); // => 's/(k^2 + s^2)'
```

## See Also

[`InverseLaplaceTransform`](../i-1/InverseLaplaceTransform.md), [`ilaplace`](../i-1/ilaplace.md), [`BilateralLaplaceTransform`](../b/BilateralLaplaceTransform.md).
