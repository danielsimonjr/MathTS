# QuantityUnit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/quantities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/quantities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
QuantityUnit(quantity: UnitInstance | QuantityArrayValue | QuantityVariableValue | number): string
```

**See Also:** [`Around`](../a-f/Around.md) · [`AroundReplace`](../a-f/AroundReplace.md) · [`IndependentPhysicalQuantity`](../g-m/IndependentPhysicalQuantity.md) · [`IndependentUnitDimension`](../g-m/IndependentUnitDimension.md) · [`MeanAround`](../g-m/MeanAround.md) · [`MixedMagnitude`](../g-m/MixedMagnitude.md) · [`NondimensionalizationTransform`](NondimensionalizationTransform.md) · [`Quantity`](Quantity.md)
<!-- END GENERATED -->

Extract the unit string of a quantity (Wolfram `QuantityUnit` parity).

## Details

- A `Unit` returns its formatted unit string; a `QuantityArray` returns its shared display unit.
- A `QuantityVariable` returns its canonical unit; a plain `number` returns `''` (dimensionless).
- An unsupported input throws `TypeError`.

## Examples

### Basic Examples

```ts
QuantityUnit(Quantity(5, 'km')); // => "km"
QuantityUnit(3.5); // => ""
```

### Scope

```ts
QuantityUnit(QuantityArray([1, 2], 'm / s')); // => "m / s"
QuantityUnit(QuantityVariable('v', 'Speed')); // => "m / s"
```

## See Also

[`Quantity`](Quantity.md), [`QuantityMagnitude`](QuantityMagnitude.md), and [`QuantityVariableCanonicalUnit`](QuantityVariableCanonicalUnit.md).
