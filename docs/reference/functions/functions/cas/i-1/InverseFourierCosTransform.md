# InverseFourierCosTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/fourier-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/fourier-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseFourierCosTransform(expr: string, w: string, t: string, options?: FourierTransformOptions): string
```

**See Also:** [`FourierCosTransform`](../f-1/FourierCosTransform.md) · [`FourierSinTransform`](../f-2/FourierSinTransform.md) · [`FourierTransform`](../f-2/FourierTransform.md) · [`InverseFourierSinTransform`](InverseFourierSinTransform.md) · [`InverseFourierTransform`](InverseFourierTransform.md) · [`ifourier`](ifourier.md) · [`symbolicFourier`](../s-3/symbolicFourier.md)
<!-- END GENERATED -->

The inverse Fourier cosine transform.

## Details

- `InverseFourierCosTransform(expr, w, t, options?)` computes the inverse Fourier cosine transform as an expression in `t`, with `options.fourierParameters` `[a, b]` (default `[0, 1]`, the unitary convention).
- Throws NoClosedFormError when no rule applies or the integral diverges.

## Examples

### Basic Examples

```ts
InverseFourierCosTransform('1/(1 + w^2)', 'w', 't'); // => 'sqrt(pi)*sqrt(2)*exp(-abs(t))/2'
```

## See Also

[`FourierCosTransform`](../f-1/FourierCosTransform.md), [`InverseFourierTransform`](InverseFourierTransform.md), [`InverseFourierSinTransform`](InverseFourierSinTransform.md).
