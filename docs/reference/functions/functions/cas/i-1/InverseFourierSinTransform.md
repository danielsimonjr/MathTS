# InverseFourierSinTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/fourier-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/fourier-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseFourierSinTransform(expr: string, w: string, t: string, options?: FourierTransformOptions): string
```

**See Also:** [`FourierCosTransform`](../f-1/FourierCosTransform.md) · [`FourierSinTransform`](../f-2/FourierSinTransform.md) · [`FourierTransform`](../f-2/FourierTransform.md) · [`InverseFourierCosTransform`](InverseFourierCosTransform.md) · [`InverseFourierTransform`](InverseFourierTransform.md) · [`ifourier`](ifourier.md) · [`symbolicFourier`](../s-3/symbolicFourier.md)
<!-- END GENERATED -->

The inverse Fourier sine transform.

## Details

- `InverseFourierSinTransform(expr, w, t, options?)` computes the inverse Fourier sine transform as an expression in `t`, with `options.fourierParameters` `[a, b]` (default `[0, 1]`, the unitary convention).
- Throws NoClosedFormError when no rule applies or the integral diverges.

## Examples

### Basic Examples

```ts
InverseFourierSinTransform('w/(1 + w^2)', 'w', 't'); // => 'sqrt(pi)*sqrt(2)*exp(-abs(t))*sign(t)/2'
```

## See Also

[`FourierSinTransform`](../f-2/FourierSinTransform.md), [`InverseFourierTransform`](InverseFourierTransform.md), [`InverseFourierCosTransform`](InverseFourierCosTransform.md).
