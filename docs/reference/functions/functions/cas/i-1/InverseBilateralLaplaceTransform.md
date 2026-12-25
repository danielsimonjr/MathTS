# InverseBilateralLaplaceTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/laplace-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/laplace-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseBilateralLaplaceTransform(expr: string, s: string, t: string, options?: InverseBilateralLaplaceOptions): string
```

**See Also:** [`BilateralLaplaceTransform`](../b/BilateralLaplaceTransform.md) · [`InverseLaplaceTransform`](InverseLaplaceTransform.md) · [`LaplaceTransform`](../j-l/LaplaceTransform.md) · [`ilaplace`](ilaplace.md)
<!-- END GENERATED -->

The inverse two-sided Laplace transform on a strip.

## Details

- `InverseBilateralLaplaceTransform(expr, s, t, options?)` inverts the two-sided Laplace transform on a strip of convergence and returns the time function with `heaviside` factors for the two sides.
- `options.region` is the strip `[min, max]` of `Re(s)`; a pole on the left gives a function for `t > 0`, a pole on the right one for `t < 0`. The default strip sits next to the imaginary axis with the poles on the axis on its left.
- Throws NoClosedFormError when no rule applies or the side of a pole is unknown.

## Examples

### Basic Examples

```ts
InverseBilateralLaplaceTransform('2/(s^2 - 1)', 's', 't'); // => '-exp(-t)*heaviside(t) - exp(t)*heaviside(-t)'
```

## See Also

[`BilateralLaplaceTransform`](../b/BilateralLaplaceTransform.md), [`LaplaceTransform`](../j-l/LaplaceTransform.md), [`InverseLaplaceTransform`](InverseLaplaceTransform.md).
