# QuantityVariablePhysicalQuantity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/quantities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/quantities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
QuantityVariablePhysicalQuantity(qv: QuantityVariableValue): string
```

**See Also:** [`Around`](../a-f/Around.md) · [`AroundReplace`](../a-f/AroundReplace.md) · [`IndependentPhysicalQuantity`](../g-m/IndependentPhysicalQuantity.md) · [`IndependentUnitDimension`](../g-m/IndependentUnitDimension.md) · [`MeanAround`](../g-m/MeanAround.md) · [`MixedMagnitude`](../g-m/MixedMagnitude.md) · [`NondimensionalizationTransform`](NondimensionalizationTransform.md) · [`Quantity`](Quantity.md)
<!-- END GENERATED -->

Return the physical quantity name of a quantity variable (Wolfram `QuantityVariablePhysicalQuantity` parity).

## Details

- The name is the canonical catalog name (for example `"Speed"` when the caller wrote `"velocity"`), the `IndependentPhysicalQuantity` name, or the unit string that the variable was built from.
- A non-`QuantityVariable` input throws `TypeError`.

## Examples

### Basic Examples

```ts
QuantityVariablePhysicalQuantity(QuantityVariable('v', 'velocity')); // => "Speed"
```

### Scope

```ts
QuantityVariablePhysicalQuantity(QuantityVariable('F', 'Force')); // => "Force"
```

## See Also

[`QuantityVariable`](QuantityVariable.md), [`QuantityVariableIdentifier`](QuantityVariableIdentifier.md), and [`QuantityVariableDimensions`](QuantityVariableDimensions.md).
