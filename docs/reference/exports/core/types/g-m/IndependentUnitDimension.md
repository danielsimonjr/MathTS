# IndependentUnitDimension

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/quantities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/quantities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
IndependentUnitDimension(name: string): IndependentUnitDimensionValue
```

**See Also:** [`Around`](../a-f/Around.md) · [`AroundReplace`](../a-f/AroundReplace.md) · [`IndependentPhysicalQuantity`](IndependentPhysicalQuantity.md) · [`MeanAround`](MeanAround.md) · [`MixedMagnitude`](MixedMagnitude.md) · [`NondimensionalizationTransform`](../n-r/NondimensionalizationTransform.md) · [`Quantity`](../n-r/Quantity.md) · [`QuantityArray`](../n-r/QuantityArray.md)
<!-- END GENERATED -->

Define a custom independent base dimension (Wolfram `IndependentUnitDimension` parity).

## Details

- The name becomes a base dimension token with dimensions `[[name, 1]]`, for example `MoneyUnit` or `WidgetUnit`.
- The result is frozen and carries `name`, `dimensions`, and the text form `IndependentUnitDimension("MoneyUnit")`.
- An empty name or a non-string throws.

## Examples

### Basic Examples

```ts
IndependentUnitDimension('MoneyUnit').name; // => "MoneyUnit"
```

### Scope

```ts
IndependentUnitDimension('MoneyUnit').dimensions; // => [["MoneyUnit", 1]]
```

## See Also

[`IndependentPhysicalQuantity`](IndependentPhysicalQuantity.md), [`isIndependentUnitDimension`](isIndependentUnitDimension.md), and [`newUnitSystem`](../n-r/newUnitSystem.md).
