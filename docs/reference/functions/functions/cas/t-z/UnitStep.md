# UnitStep

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/discrete-calculus/discrete-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/discrete-calculus/discrete-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
UnitStep(...x: number[]): number
```

**See Also:** [`BilateralZTransform`](../b/BilateralZTransform.md) · [`DiscreteConvolve`](../d-1/DiscreteConvolve.md) · [`DiscreteDelta`](../d-1/DiscreteDelta.md) · [`InverseBilateralZTransform`](../i-1/InverseBilateralZTransform.md) · [`InverseFourierSequenceTransform`](../i-1/InverseFourierSequenceTransform.md) · [`ListZTransform`](../j-l/ListZTransform.md) · [`UnilateralDiscreteConvolve`](UnilateralDiscreteConvolve.md)
<!-- END GENERATED -->

The unit step: 1 for non-negative arguments.

## Details

- `UnitStep(...x)` gives 1 when every argument is non-negative, else 0.
- Each argument is a number; with symbolic arguments the result is an expression.

## Examples

### Basic Examples

```ts
UnitStep(0); // => 1
UnitStep(-2, 3); // => 0
```

## See Also

[`DiscreteDelta`](../d-1/DiscreteDelta.md), `KroneckerDelta`, [`heaviside`](../../../arithmetic/ufuncs/f-n/heaviside.md).
