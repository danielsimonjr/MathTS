# InverseLaplaceTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/laplace-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/laplace-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseLaplaceTransform(expr: string, s: string, t: string): string
```

**See Also:** [`BilateralLaplaceTransform`](../b/BilateralLaplaceTransform.md) · [`InverseBilateralLaplaceTransform`](InverseBilateralLaplaceTransform.md) · [`LaplaceTransform`](../j-l/LaplaceTransform.md) · [`ilaplace`](ilaplace.md)
<!-- END GENERATED -->

The inverse one-sided Laplace transform.

## Details

- `InverseLaplaceTransform(expr, s, t)` computes the inverse Laplace transform as an expression in `t`; the same function as `ilaplace`, with required variables.
- Throws NoClosedFormError when no rule applies.

## Examples

### Basic Examples

```ts
InverseLaplaceTransform('1/(s + 1)', 's', 't'); // => 'exp(-t)'
```

## See Also

[`LaplaceTransform`](../j-l/LaplaceTransform.md), [`ilaplace`](ilaplace.md), [`InverseBilateralLaplaceTransform`](InverseBilateralLaplaceTransform.md).
