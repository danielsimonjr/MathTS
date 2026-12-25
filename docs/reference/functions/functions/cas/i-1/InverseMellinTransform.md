# InverseMellinTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/mellin-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/mellin-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseMellinTransform(expr: string, s: string, x: string, options?: InverseMellinOptions): string
```

**See Also:** [`MellinConvolve`](../m/MellinConvolve.md) · [`MellinTransform`](../m/MellinTransform.md)
<!-- END GENERATED -->

The inverse Mellin transform.

## Details

- `InverseMellinTransform(expr, s, x)` computes `1/(2*pi*i) * integral of F(s)*x^(-s) ds` over the vertical line, as an expression in `x`.
- Throws NoClosedFormError when no rule applies.

## Examples

### Basic Examples

```ts
InverseMellinTransform('gamma(s)', 's', 'x'); // => 'exp(-x)'
```

## See Also

[`MellinTransform`](../m/MellinTransform.md), [`MellinConvolve`](../m/MellinConvolve.md), [`InverseLaplaceTransform`](InverseLaplaceTransform.md).
