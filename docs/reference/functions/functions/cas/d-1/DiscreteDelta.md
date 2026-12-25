# DiscreteDelta

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/discrete-calculus/discrete-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/discrete-calculus/discrete-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
DiscreteDelta(...n: number[]): number
```

**See Also:** [`BilateralZTransform`](../b/BilateralZTransform.md) · [`DiscreteConvolve`](DiscreteConvolve.md) · [`InverseBilateralZTransform`](../i-1/InverseBilateralZTransform.md) · [`InverseFourierSequenceTransform`](../i-1/InverseFourierSequenceTransform.md) · [`ListZTransform`](../j-l/ListZTransform.md) · [`UnilateralDiscreteConvolve`](../t-z/UnilateralDiscreteConvolve.md) · [`UnitStep`](../t-z/UnitStep.md)
<!-- END GENERATED -->

The discrete delta: 1 at zero, else 0.

## Details

- `DiscreteDelta(...x)` gives 1 when every argument is 0, else 0.
- Each argument is a number; with symbolic arguments the result is an expression.

## Examples

### Basic Examples

```ts
DiscreteDelta(0, 0); // => 1
DiscreteDelta(0, 3); // => 0
```

## See Also

[`UnitStep`](../t-z/UnitStep.md), `DiracDelta`, `KroneckerDelta.
