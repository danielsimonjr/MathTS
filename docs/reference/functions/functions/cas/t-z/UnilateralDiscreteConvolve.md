# UnilateralDiscreteConvolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/discrete-calculus/discrete-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/discrete-calculus/discrete-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
UnilateralDiscreteConvolve(f: string, g: string, n: string, m: string): string
```

**See Also:** [`BilateralZTransform`](../b/BilateralZTransform.md) · [`DiscreteConvolve`](../d-1/DiscreteConvolve.md) · [`DiscreteDelta`](../d-1/DiscreteDelta.md) · [`InverseBilateralZTransform`](../i-1/InverseBilateralZTransform.md) · [`InverseFourierSequenceTransform`](../i-1/InverseFourierSequenceTransform.md) · [`ListZTransform`](../j-l/ListZTransform.md) · [`UnitStep`](UnitStep.md)
<!-- END GENERATED -->

The one-sided convolution of two sequences.

## Details

- `UnilateralDiscreteConvolve(f, g, n, m)` computes `sum f(k)*g(m - k)` for `k = 0..m` and `m >= 0`; the sequences follow the forms of `DiscreteConvolve`.

## Examples

### Basic Examples

```ts
UnilateralDiscreteConvolve('n', '1', 'n', 'm'); // => 'm*(m + 1)/2'
```

## See Also

[`DiscreteConvolve`](../d-1/DiscreteConvolve.md), [`DiscreteShift`](../d-1/DiscreteShift.md), [`DirichletConvolve`](../d-1/DirichletConvolve.md).
