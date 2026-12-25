# UnilateralConvolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/unilateral-convolve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/unilateral-convolve.ts)

**Surfaces:** functions export

**Usage**

```ts
UnilateralConvolve(f: string, g: string, x: string, y: string): string
```

<!-- END GENERATED -->

The one-sided convolution of two functions.

## Details

- `UnilateralConvolve(f, g, x, y)` computes `integral from 0 to y of f(x)*g(y - x) dx` for `y > 0`.
- It is the inverse Laplace transform of the product of the transforms, so both operands need a transform, and the product an inverse.
- Throws NoClosedFormError when no rule applies.

## Examples

### Basic Examples

```ts
UnilateralConvolve('exp(-x)', 'x', 'x', 'y'); // => 'y + exp(-y) - 1'
```

## See Also

[`UnilateralDiscreteConvolve`](UnilateralDiscreteConvolve.md), [`LaplaceTransform`](../j-l/LaplaceTransform.md), [`MellinConvolve`](../m/MellinConvolve.md).
