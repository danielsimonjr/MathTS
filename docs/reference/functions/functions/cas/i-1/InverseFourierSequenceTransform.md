# InverseFourierSequenceTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/discrete-calculus/discrete-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/discrete-calculus/discrete-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseFourierSequenceTransform(F: string, w: string, n: string): string
```

**See Also:** [`BilateralZTransform`](../b/BilateralZTransform.md) · [`DiscreteConvolve`](../d-1/DiscreteConvolve.md) · [`DiscreteDelta`](../d-1/DiscreteDelta.md) · [`InverseBilateralZTransform`](InverseBilateralZTransform.md) · [`ListZTransform`](../j-l/ListZTransform.md) · [`UnilateralDiscreteConvolve`](../t-z/UnilateralDiscreteConvolve.md) · [`UnitStep`](../t-z/UnitStep.md)
<!-- END GENERATED -->

The sequence behind a Fourier sequence transform.

## Details

- `InverseFourierSequenceTransform(F, w, n)` computes `1/(2*pi) * integral of F(w)*exp(i*w*n) dw` over one period; it inverts `FourierSequenceTransform`.

## Examples

### Basic Examples

```ts
InverseFourierSequenceTransform(
  FourierSequenceTransform('unitStep(n)*(1/2)^n', 'n', 'w'),
  'w',
  'n'
); // => 'UnitStep(n)/2^n'
```

### See Also

`[FourierSequenceTransform](../f-1/FourierSequenceTransform.md)`, `[InverseZTransform](InverseZTransform.md)`, `inverseFourier`
