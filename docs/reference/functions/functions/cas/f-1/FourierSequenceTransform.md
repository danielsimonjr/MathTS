# FourierSequenceTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-sums/sequence-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-sums/sequence-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
FourierSequenceTransform(expr: string, n: string, w: string): string
```

**See Also:** [`ExponentialGeneratingFunction`](../e/ExponentialGeneratingFunction.md) · [`GeneratingFunction`](../g-h/GeneratingFunction.md) · [`InverseZTransform`](../i-1/InverseZTransform.md) · [`ZTransform`](../t-z/ZTransform.md) · [`iztrans`](../i-2/iztrans.md) · [`ztrans`](../t-z/ztrans.md)
<!-- END GENERATED -->

The Fourier transform of a sequence over all integers.

## Details

- `FourierSequenceTransform(expr, n, w)` computes `sum over all integers n of f(n)*exp(-i*n*w)`.
- Each term must decay on both sides, for example by `unitStep(n)*a^n` or `a^abs(n)`; a term with `abs(a) = 1` on the whole line gives a train of impulses in the form `diracComb`.
- A parameter base of a decaying term is taken with a modulus below 1.
- Throws NoClosedFormError when no rule applies or the sum diverges.

## Examples

### Basic Examples

```ts
FourierSequenceTransform('unitStep(n)*(1/2)^n', 'n', 'w'); // => '2/(2 - exp(-i*w))'
```

## See Also

[`InverseFourierSequenceTransform`](../i-1/InverseFourierSequenceTransform.md), [`ZTransform`](../t-z/ZTransform.md), [`BilateralZTransform`](../b/BilateralZTransform.md).
