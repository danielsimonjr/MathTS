# symbolicFourier

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/fourier-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/fourier-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
symbolicFourier(expr: string, t = 't', w = 'w'): string
```

**See Also:** [`FourierCosTransform`](../f-1/FourierCosTransform.md) · [`FourierSinTransform`](../f-2/FourierSinTransform.md) · [`FourierTransform`](../f-2/FourierTransform.md) · [`InverseFourierCosTransform`](../i-1/InverseFourierCosTransform.md) · [`InverseFourierSinTransform`](../i-1/InverseFourierSinTransform.md) · [`InverseFourierTransform`](../i-1/InverseFourierTransform.md) · [`ifourier`](../i-1/ifourier.md)
<!-- END GENERATED -->

The symbolic Fourier transform (MATLAB `fourier`).

## Details

- `symbolicFourier(expr, t?, w?)` computes `integral of f(t)*exp(-i*w*t) dt`; `sympref('FourierParameters', [c, s])` changes the convention.

## Examples

### Basic Examples

```ts
symbolicFourier('exp(-t^2)', 't', 'w'); // => 'sqrt(pi)*exp(-w^2/4)'
```

### See Also

`[ifourier](../i-1/ifourier.md)`, `[FourierTransform](../f-2/FourierTransform.md)`, `[sympref](../s-4/sympref.md)`
