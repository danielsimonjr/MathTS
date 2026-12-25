# InverseBilateralZTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/discrete-calculus/discrete-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/discrete-calculus/discrete-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseBilateralZTransform(F: string, z: string, n: string, options: InverseBilateralZTransformOptions = {}): string
```

**See Also:** [`BilateralZTransform`](../b/BilateralZTransform.md) · [`DiscreteConvolve`](../d-1/DiscreteConvolve.md) · [`DiscreteDelta`](../d-1/DiscreteDelta.md) · [`InverseFourierSequenceTransform`](InverseFourierSequenceTransform.md) · [`ListZTransform`](../j-l/ListZTransform.md) · [`UnilateralDiscreteConvolve`](../t-z/UnilateralDiscreteConvolve.md) · [`UnitStep`](../t-z/UnitStep.md)
<!-- END GENERATED -->

The sequence behind a bilateral z-transform.

## Details

- `InverseBilateralZTransform(F, z, n)` returns the two-sided sequence of the rational function of `z`: right-sided parts carry a `UnitStep(n)`, left-sided parts their mirror terms.
- A pole inside the unit circle gives the right-sided part, one outside the left-sided part.

## Examples

### Basic Examples

```ts
InverseBilateralZTransform('z/(z - 1/2)', 'z', 'n'); // => 'UnitStep(n)/2^n'
```

## See Also

[`BilateralZTransform`](../b/BilateralZTransform.md), [`ZTransform`](../t-z/ZTransform.md), [`FourierSequenceTransform`](../f-1/FourierSequenceTransform.md).
