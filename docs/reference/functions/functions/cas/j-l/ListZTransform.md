# ListZTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/discrete-calculus/discrete-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/discrete-calculus/discrete-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
ListZTransform(list: readonly ListZTransformEntry[], z: string, start?: number): string
ListZTransform(list: readonly number[], z: number, start?: number): number
ListZTransform(list: readonly number[], z: Complex, start?: number): Complex
ListZTransform(list: readonly ListZTransformEntry[], z: string | number | Complex, start = 0): string | number | Complex
```

**See Also:** [`BilateralZTransform`](../b/BilateralZTransform.md) · [`DiscreteConvolve`](../d-1/DiscreteConvolve.md) · [`DiscreteDelta`](../d-1/DiscreteDelta.md) · [`InverseBilateralZTransform`](../i-1/InverseBilateralZTransform.md) · [`InverseFourierSequenceTransform`](../i-1/InverseFourierSequenceTransform.md) · [`UnilateralDiscreteConvolve`](../t-z/UnilateralDiscreteConvolve.md) · [`UnitStep`](../t-z/UnitStep.md)
<!-- END GENERATED -->

The z-transform of a finite list.

## Details

- `ListZTransform(list, z, start?)` computes the finite z-transform; with a number it evaluates at that `z` (default index start 0), with a complex number it evaluates there too.
- Symbolic forms take the index as an expression.

## Examples

### Basic Examples

```ts
ListZTransform([1, 2, 3], 2); // => 2.75
```

## See Also

[`ZTransform`](../t-z/ZTransform.md), [`InverseZTransform`](../i-1/InverseZTransform.md), [`BilateralZTransform`](../b/BilateralZTransform.md).
