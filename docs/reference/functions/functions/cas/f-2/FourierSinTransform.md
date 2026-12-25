# FourierSinTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/fourier-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/fourier-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
FourierSinTransform(expr: string, t: string, w: string, options?: FourierTransformOptions): string
```

**See Also:** [`FourierCosTransform`](../f-1/FourierCosTransform.md) · [`FourierTransform`](FourierTransform.md) · [`InverseFourierCosTransform`](../i-1/InverseFourierCosTransform.md) · [`InverseFourierSinTransform`](../i-1/InverseFourierSinTransform.md) · [`InverseFourierTransform`](../i-1/InverseFourierTransform.md) · [`ifourier`](../i-1/ifourier.md) · [`symbolicFourier`](../s-3/symbolicFourier.md)
<!-- END GENERATED -->

The Fourier sine transform of an expression.

## Details

- `FourierSinTransform(expr, t, w, options?)` is the sine half of the Fourier transform; it assumes the extension of `expr` to negative `t` is odd.
- `options.fourierParameters` is `[a, b]`, default `[0, 1]`, which gives the unitary convention.
- Throws NoClosedFormError when no rule applies or the integral diverges.

## Examples

### Basic Examples

```ts
FourierSinTransform('exp(-t)*unitStep(t)', 't', 'w'); // => 'w*sqrt(2)/((w^2 + 1)*sqrt(pi))'
```

## See Also

[`FourierTransform`](FourierTransform.md), [`FourierCosTransform`](../f-1/FourierCosTransform.md), [`InverseFourierSinTransform`](../i-1/InverseFourierSinTransform.md).
