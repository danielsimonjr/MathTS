# FourierTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/fourier-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/fourier-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
FourierTransform(expr: string, t: string, w: string, options?: FourierTransformOptions): string
```

**See Also:** [`FourierCosTransform`](../f-1/FourierCosTransform.md) · [`FourierSinTransform`](FourierSinTransform.md) · [`InverseFourierCosTransform`](../i-1/InverseFourierCosTransform.md) · [`InverseFourierSinTransform`](../i-1/InverseFourierSinTransform.md) · [`InverseFourierTransform`](../i-1/InverseFourierTransform.md) · [`ifourier`](../i-1/ifourier.md) · [`symbolicFourier`](../s-3/symbolicFourier.md)
<!-- END GENERATED -->

The Fourier transform of an expression.

## Details

- `FourierTransform(expr, t, w, options?)` computes the Fourier transform as an expression in `w`.
- `options.fourierParameters` is `[a, b]`, default `[0, 1]`, which gives the unitary convention `b*(2*pi)^(a - 1)` times the plain exponential integral `integral of f(t)*exp(-i*b*w*t) dt`.
- Throws NoClosedFormError when no rule applies or the integral diverges.

## Examples

### Basic Examples

```ts
FourierTransform('exp(-abs(t))', 't', 'w'); // => 'sqrt(2)/((w^2 + 1)*sqrt(pi))'
```

### Properties and Relations

```ts
InverseFourierTransform(FourierTransform('exp(-abs(t))', 't', 'w'), 'w', 't'); // => 'exp(-abs(t))'
```

## See Also

[`InverseFourierTransform`](../i-1/InverseFourierTransform.md), [`FourierCosTransform`](../f-1/FourierCosTransform.md), [`FourierSinTransform`](FourierSinTransform.md), [`symbolicFourier`](../s-3/symbolicFourier.md).
