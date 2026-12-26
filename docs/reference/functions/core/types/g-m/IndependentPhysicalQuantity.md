# IndependentPhysicalQuantity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/quantities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/quantities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
IndependentPhysicalQuantity(name: string, dimension?: IndependentUnitDimensionValue | string | readonly DimensionPowerPair[], canonicalUnit?: string): IndependentPhysicalQuantityValue
```

**See Also:** [`Around`](../a-f/Around.md) · [`AroundReplace`](../a-f/AroundReplace.md) · [`IndependentUnitDimension`](IndependentUnitDimension.md) · [`MeanAround`](MeanAround.md) · [`MixedMagnitude`](MixedMagnitude.md) · [`NondimensionalizationTransform`](../n-r/NondimensionalizationTransform.md) · [`Quantity`](../n-r/Quantity.md) · [`QuantityArray`](../n-r/QuantityArray.md)
<!-- END GENERATED -->

Define a custom physical quantity backed by an independent or composite dimension.

## Details

- Without a dimension, the quantity gets the independent dimension `[[name + 'Unit', 1]]` and the canonical unit is the name itself.
- An `IndependentUnitDimension` supplies the dimension directly; a unit string (`'W'`) is parsed into its SI dimension pairs and becomes the canonical unit; explicit `[dimensionName, exponent]` pairs are accepted verbatim.
- The quantity registers itself for lookup by `QuantityVariable` and carries `name`, `canonicalUnit` and `dimensions`.
- An empty name, an empty dimension list, or a mismatched argument type throws.

## Examples

### Basic Examples

```ts
const currency = IndependentPhysicalQuantity('Currency');
currency.dimensions; // => [["CurrencyUnit", 1]]
```

### Scope

```ts
IndependentPhysicalQuantity('Currency2', IndependentUnitDimension('MoneyUnit'), 'USD')
  .canonicalUnit;
// => "USD"
IndependentPhysicalQuantity('Duty', 'W').dimensions;
// => [["LengthUnit", 2], ["MassUnit", 1], ["TimeUnit", -3]]
```

## See Also

[`IndependentUnitDimension`](IndependentUnitDimension.md), [`QuantityVariable`](../n-r/QuantityVariable.md), and [`isIndependentPhysicalQuantity`](isIndependentPhysicalQuantity.md).
