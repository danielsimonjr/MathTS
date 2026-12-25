# BilateralZTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/discrete-calculus/discrete-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/discrete-calculus/discrete-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
BilateralZTransform(f: string, n: string, z: string): BilateralZTransformResult
```

**See Also:** [`DiscreteConvolve`](../d-1/DiscreteConvolve.md) · [`DiscreteDelta`](../d-1/DiscreteDelta.md) · [`InverseBilateralZTransform`](../i-1/InverseBilateralZTransform.md) · [`InverseFourierSequenceTransform`](../i-1/InverseFourierSequenceTransform.md) · [`ListZTransform`](../j-l/ListZTransform.md) · [`UnilateralDiscreteConvolve`](../t-z/UnilateralDiscreteConvolve.md) · [`UnitStep`](../t-z/UnitStep.md)
<!-- END GENERATED -->

The bilateral z-transform over all integers.

## Details

- `BilateralZTransform(f, n, z)` computes the sum of `f(n)*z^(-n)` over all integers `n`.
- Returns a record `{ expression, inner, outer }`: the transform, and the ring `inner < |z| < outer` where the sum converges; `outer` can be `'Infinity'`.
- Throws a RangeError when the sum converges for no `z`, such as for a non-decaying `f`, or when `n` and `z` are the same name.

## Examples

### Basic Examples

```ts
BilateralZTransform('(1/2)^abs(n)', 'n', 'z'); // => { expression: '-3*z/(2*z^2 - 5*z + 2)', inner: '1/2', outer: '2' }
```

## See Also

[`InverseBilateralZTransform`](../i-1/InverseBilateralZTransform.md), [`ZTransform`](../t-z/ZTransform.md), [`ztrans`](../t-z/ztrans.md).
