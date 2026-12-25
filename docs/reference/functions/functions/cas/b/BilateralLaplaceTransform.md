# BilateralLaplaceTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/laplace-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/laplace-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
BilateralLaplaceTransform(expr: string, t: string, s: string): string
```

**See Also:** [`InverseBilateralLaplaceTransform`](../i-1/InverseBilateralLaplaceTransform.md) · [`InverseLaplaceTransform`](../i-1/InverseLaplaceTransform.md) · [`LaplaceTransform`](../j-l/LaplaceTransform.md) · [`ilaplace`](../i-1/ilaplace.md)
<!-- END GENERATED -->

The two-sided Laplace transform: an integral over the whole line.

## Details

- `BilateralLaplaceTransform(expr, t, s)` computes `integral over the line of f(t)*exp(-s*t) dt` as an expression in `s`.
- Each term must decay on both sides, for example by a step, `abs` or a Gaussian factor.
- The result holds on the strip where all terms converge.
- Throws NoClosedFormError when no rule applies or no strip of convergence exists.

## Examples

### Basic Examples

```ts
BilateralLaplaceTransform('exp(-t)*heaviside(t)', 't', 's'); // => '1/(s + 1)'
```

## See Also

[`LaplaceTransform`](../j-l/LaplaceTransform.md), [`InverseLaplaceTransform`](../i-1/InverseLaplaceTransform.md), [`BilateralZTransform`](BilateralZTransform.md).
