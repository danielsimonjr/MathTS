# FourierCosTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/fourier-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/fourier-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
FourierCosTransform(expr: string, t: string, w: string, options?: FourierTransformOptions): string
```

**See Also:** [`FourierSinTransform`](../f-2/FourierSinTransform.md) · [`FourierTransform`](../f-2/FourierTransform.md) · [`InverseFourierCosTransform`](../i-1/InverseFourierCosTransform.md) · [`InverseFourierSinTransform`](../i-1/InverseFourierSinTransform.md) · [`InverseFourierTransform`](../i-1/InverseFourierTransform.md) · [`ifourier`](../i-1/ifourier.md) · [`symbolicFourier`](../s-3/symbolicFourier.md)
<!-- END GENERATED -->

The Fourier cosine transform of an expression.

## Details

- `FourierCosTransform(expr, t, w, options?)` is the cosine half of the Fourier transform; it assumes the extension of `expr` to negative `t` is even.
- `options.fourierParameters` is `[a, b]`, default `[0, 1]`, which gives the unitary convention: the transform is `b*(2*pi)^(a - 1)` times the plain cosine integral.
- Throws NoClosedFormError when no rule applies or the integral diverges.

## Examples

### Basic Examples

```ts
FourierCosTransform('exp(-t)*unitStep(t)', 't', 'w'); // => 'sqrt(2)/((w^2 + 1)*sqrt(pi))'
```

## See Also

[`FourierTransform`](../f-2/FourierTransform.md), [`FourierSinTransform`](../f-2/FourierSinTransform.md), [`InverseFourierCosTransform`](../i-1/InverseFourierCosTransform.md).
