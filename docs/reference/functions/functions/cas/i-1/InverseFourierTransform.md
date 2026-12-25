# InverseFourierTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/fourier-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/fourier-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseFourierTransform(expr: string, w: string, t: string, options?: FourierTransformOptions): string
```

**See Also:** [`FourierCosTransform`](../f-1/FourierCosTransform.md) · [`FourierSinTransform`](../f-2/FourierSinTransform.md) · [`FourierTransform`](../f-2/FourierTransform.md) · [`InverseFourierCosTransform`](InverseFourierCosTransform.md) · [`InverseFourierSinTransform`](InverseFourierSinTransform.md) · [`ifourier`](ifourier.md) · [`symbolicFourier`](../s-3/symbolicFourier.md)
<!-- END GENERATED -->

The inverse Fourier transform.

## Details

- `InverseFourierTransform(expr, w, t, options?)` computes the inverse Fourier transform as an expression in `t`; it inverts `FourierTransform` with the same `options.fourierParameters` `[a, b]` (default `[0, 1]`, the unitary convention).
- Throws NoClosedFormError when no rule applies or the integral diverges.

## Examples

### Basic Examples

```ts
InverseFourierTransform(FourierTransform('exp(-abs(t))', 't', 'w'), 'w', 't'); // => 'exp(-abs(t))'
```

## See Also

[`FourierTransform`](../f-2/FourierTransform.md), [`InverseFourierCosTransform`](InverseFourierCosTransform.md), [`InverseFourierSinTransform`](InverseFourierSinTransform.md), [`ifourier`](ifourier.md).
