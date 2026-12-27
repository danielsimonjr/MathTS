# QuantityVariableCanonicalUnit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/quantities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/quantities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
QuantityVariableCanonicalUnit(qv: QuantityVariableValue): string
```

**See Also:** [`Around`](../a-f/Around.md) · [`AroundReplace`](../a-f/AroundReplace.md) · [`IndependentPhysicalQuantity`](../g-m/IndependentPhysicalQuantity.md) · [`IndependentUnitDimension`](../g-m/IndependentUnitDimension.md) · [`MeanAround`](../g-m/MeanAround.md) · [`MixedMagnitude`](../g-m/MixedMagnitude.md) · [`NondimensionalizationTransform`](NondimensionalizationTransform.md) · [`Quantity`](Quantity.md)
<!-- END GENERATED -->

Return the canonical unit string of a quantity variable (Wolfram `QuantityVariableCanonicalUnit` parity).

## Details

- For a `Speed` variable the canonical unit is `"m / s"`; for `Force` it is `"N"`.
- A variable built from an `IndependentPhysicalQuantity` carries that quantity's canonical unit, and one built from a unit string carries its SI-canonical unit.
- A non-`QuantityVariable` input throws `TypeError`.

## Examples

### Basic Examples

```ts
QuantityVariableCanonicalUnit(QuantityVariable('v', 'Speed')); // => "m / s"
QuantityVariableCanonicalUnit(QuantityVariable('F', 'Force')); // => "N"
```

## See Also

[`QuantityVariable`](QuantityVariable.md), [`QuantityUnit`](QuantityUnit.md), and [`QuantityVariableDimensions`](QuantityVariableDimensions.md).
