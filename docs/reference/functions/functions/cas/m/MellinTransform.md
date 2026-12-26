# MellinTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/mellin-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/mellin-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
MellinTransform(expr: string, x: string, s: string): string
```

**See Also:** [`InverseMellinTransform`](../i-1/InverseMellinTransform.md) · [`MellinConvolve`](MellinConvolve.md)
<!-- END GENERATED -->

The Mellin transform of an expression.

## Details

- `MellinTransform(expr, x, s)` computes `integral from 0 to infinity of f(x)*x^(s - 1) dx` as an expression in `s`.
- The rules cover powers on a window, exponentials `exp(-a*x^m)`, sines, `(a + b*x^m)^q`, `log(1 + x)`, `atan`, `erfc`, `expIntegralE1`, Bessel J and K, `1/(exp(x) - 1)` and impulses, times powers and logarithms of `x`.
- Every term must converge on a common strip of `s`.
- Throws NoClosedFormError when no rule applies or the integral converges for no `s`.

## Examples

### Basic Examples

```ts
MellinTransform('exp(-x)', 'x', 's'); // => 'gamma(s)'
```

### Properties and Relations

```ts
InverseMellinTransform(MellinTransform('exp(-x)', 'x', 's'), 's', 'x'); // => 'exp(-x)'
```

## See Also

[`InverseMellinTransform`](../i-1/InverseMellinTransform.md), [`MellinConvolve`](MellinConvolve.md), [`LaplaceTransform`](../j-l/LaplaceTransform.md).
