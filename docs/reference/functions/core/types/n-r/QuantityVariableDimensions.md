# QuantityVariableDimensions

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/quantities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/quantities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
QuantityVariableDimensions(qv: QuantityVariableValue): readonly DimensionPowerPair[]
```

**See Also:** [`Around`](../a-f/Around.md) · [`AroundReplace`](../a-f/AroundReplace.md) · [`IndependentPhysicalQuantity`](../g-m/IndependentPhysicalQuantity.md) · [`IndependentUnitDimension`](../g-m/IndependentUnitDimension.md) · [`MeanAround`](../g-m/MeanAround.md) · [`MixedMagnitude`](../g-m/MixedMagnitude.md) · [`NondimensionalizationTransform`](NondimensionalizationTransform.md) · [`Quantity`](Quantity.md)
<!-- END GENERATED -->

Return the physical dimensions of a quantity variable (Wolfram `QuantityVariableDimensions` parity).

## Details

- The dimensions are `readonly [dimensionName, exponent]` pairs in Wolfram's naming: a `Force` variable is `[["LengthUnit", 1], ["MassUnit", 1], ["TimeUnit", -2]]`.
- Dimensions come from the catalog entry, the `IndependentPhysicalQuantity`, or the parsed unit string that the variable was built from.
- A non-`QuantityVariable` input throws `TypeError`.

## Examples

### Basic Examples

```ts
const dims = QuantityVariableDimensions(QuantityVariable('F', 'Force'));
dims; // => [["LengthUnit", 1], ["MassUnit", 1], ["TimeUnit", -2]]
```

### Scope

```ts
QuantityVariableDimensions(QuantityVariable('v', 'Speed'));
// => [["LengthUnit", 1], ["TimeUnit", -1]]
```

## See Also

[`QuantityVariable`](QuantityVariable.md), [`QuantityVariableCanonicalUnit`](QuantityVariableCanonicalUnit.md), and [`symbolicUnits`](../s-v/symbolicUnits.md).
