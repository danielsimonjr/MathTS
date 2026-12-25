# DiscreteConvolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/discrete-calculus/discrete-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/discrete-calculus/discrete-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
DiscreteConvolve(f: string, g: string, n: string, m: string): string
```

**See Also:** [`BilateralZTransform`](../b/BilateralZTransform.md) · [`DiscreteDelta`](DiscreteDelta.md) · [`InverseBilateralZTransform`](../i-1/InverseBilateralZTransform.md) · [`InverseFourierSequenceTransform`](../i-1/InverseFourierSequenceTransform.md) · [`ListZTransform`](../j-l/ListZTransform.md) · [`UnilateralDiscreteConvolve`](../t-z/UnilateralDiscreteConvolve.md) · [`UnitStep`](../t-z/UnitStep.md)
<!-- END GENERATED -->

The convolution of two sequences over all integers.

## Details

- `DiscreteConvolve(f, g, n, m)` computes `sum f(k)*g(m - k)` over all integers `k`, as text in `m` with `UnitStep` and `DiscreteDelta` factors.
- `f` and `g` are sums of polynomials times powers, sines and cosines, with the factors `UnitStep(n - a)` and `DiscreteDelta(n - a)`; `abs(n)` is allowed.
- Throws a RangeError when the sum diverges or a factor has another form.

## Examples

### Basic Examples

```ts
DiscreteConvolve('2^(-n)*UnitStep(n)', 'UnitStep(n)', 'n', 'm'); // => 'UnitStep(m)*(2 - 1/2^m)'
```

## See Also

[`UnilateralDiscreteConvolve`](../t-z/UnilateralDiscreteConvolve.md), [`DiscreteShift`](DiscreteShift.md), [`BilateralZTransform`](../b/BilateralZTransform.md).
