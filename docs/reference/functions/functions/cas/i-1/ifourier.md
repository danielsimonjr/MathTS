# ifourier

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/fourier-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/fourier-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
ifourier(expr: string, w = 'w', t = 't'): string
```

**See Also:** [`FourierCosTransform`](../f-1/FourierCosTransform.md) · [`FourierSinTransform`](../f-2/FourierSinTransform.md) · [`FourierTransform`](../f-2/FourierTransform.md) · [`InverseFourierCosTransform`](InverseFourierCosTransform.md) · [`InverseFourierSinTransform`](InverseFourierSinTransform.md) · [`InverseFourierTransform`](InverseFourierTransform.md) · [`symbolicFourier`](../s-3/symbolicFourier.md)
<!-- END GENERATED -->

The inverse symbolic Fourier transform (MATLAB name).

## Details

- `ifourier(expr, w?, t?)` inverts the symbol transform of `symbolicFourier`; `sympref('FourierParameters', [c, s])` changes the convention.

## Examples

### Basic Examples

```ts
ifourier('2/(1 + w^2)', 'w', 't'); // => 'exp(-abs(t))'
```

### See Also

`[symbolicFourier](../s-3/symbolicFourier.md)`, `[InverseFourierTransform](InverseFourierTransform.md)`, `[sympref](../s-4/sympref.md)`
