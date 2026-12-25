# MellinConvolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/mellin-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/mellin-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
MellinConvolve(f: string, g: string, x: string, y: string): string
```

**See Also:** [`InverseMellinTransform`](../i-1/InverseMellinTransform.md) · [`MellinTransform`](MellinTransform.md)
<!-- END GENERATED -->

The Mellin convolution of two expressions.

## Details

- `MellinConvolve(f, g, x, y)` computes `integral from 0 to infinity of f(x)*g(y/x)/x dx`, as a function of `y`.
- It is the inverse Mellin transform of the product of the transforms of `f` and `g`, so both need a transform with a common strip.
- Throws NoClosedFormError when no rule applies or the integral diverges.

## Examples

### Basic Examples

```ts
MellinConvolve('exp(-x)', 'exp(-2*x)', 'x', 'y'); // => '2*besselK(0, 2*sqrt(y)*sqrt(2))'
```

## See Also

[`MellinTransform`](MellinTransform.md), [`InverseMellinTransform`](../i-1/InverseMellinTransform.md), [`UnilateralConvolve`](../t-z/UnilateralConvolve.md).
