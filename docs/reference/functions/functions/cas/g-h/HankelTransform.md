# HankelTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/hankel-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/hankel-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
HankelTransform(expr: string, r: string, s: string, options?: HankelTransformOptions): string
```

**See Also:** [`InverseHankelTransform`](../i-1/InverseHankelTransform.md)
<!-- END GENERATED -->

The Hankel transform of an expression.

## Details

- `HankelTransform(expr, r, s, options?)` computes `integral from 0 to infinity of f(r)*besselJ(nu, r*s)*r dr` for `s > 0`.
- `options.order` sets the Bessel order `nu` (default 0).
- The rules cover powers, exponentials and Gaussians times powers, windows, `sqrt(a^2 - r^2)`, `(r^2 + a^2)^(-m)`, `sin(b*r)/r`, Bessel functions and impulses.
- Throws NoClosedFormError when no rule applies or the integral diverges.

## Examples

### Basic Examples

```ts
HankelTransform('exp(-r)', 'r', 's'); // => '1/(s^2 + 1)^(3/2)'
```

## See Also

[`InverseHankelTransform`](../i-1/InverseHankelTransform.md), [`LaplaceTransform`](../j-l/LaplaceTransform.md), [`FourierTransform`](../f-2/FourierTransform.md).
