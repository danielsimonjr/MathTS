# IndependentUnitDimension

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/quantities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/quantities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
IndependentUnitDimension(name: string): IndependentUnitDimensionValue
```

**See Also:** [`Around`](Around.md) · [`AroundReplace`](AroundReplace.md) · [`IndependentPhysicalQuantity`](IndependentPhysicalQuantity.md) · [`MeanAround`](../m-s/MeanAround.md) · [`MixedMagnitude`](../m-s/MixedMagnitude.md) · [`NondimensionalizationTransform`](../m-s/NondimensionalizationTransform.md) · [`Quantity`](../m-s/Quantity.md) · [`QuantityArray`](../m-s/QuantityArray.md)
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

`IndependentPhysicalQuantity`, `isIndependentUnitDimension`, and `newUnitSystem`.
