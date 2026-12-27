# Quantity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/quantities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/quantities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
Quantity(expr: string): UnitInstance
Quantity(magnitude: Numeric, unit: string | UnitInstance): UnitInstance
Quantity(mixed: MixedMagnitudeValue, units: readonly string[]): UnitInstance
Quantity(magnitudes: readonly number[] | Float64Array, unit: string | UnitInstance): QuantityArrayValue
```

**See Also:** [`Around`](../a-f/Around.md) · [`AroundReplace`](../a-f/AroundReplace.md) · [`IndependentPhysicalQuantity`](../g-m/IndependentPhysicalQuantity.md) · [`IndependentUnitDimension`](../g-m/IndependentUnitDimension.md) · [`MeanAround`](../g-m/MeanAround.md) · [`MixedMagnitude`](../g-m/MixedMagnitude.md) · [`NondimensionalizationTransform`](NondimensionalizationTransform.md) · [`QuantityArray`](QuantityArray.md)
<!-- END GENERATED -->

Construct a quantity (Wolfram `Quantity` parity).

## Details

- `Quantity('5 km')` parses a unit-quantity string into a `Unit`.
- `Quantity(5, 'km')` pairs a magnitude with a unit string or `Unit` instance.
- `Quantity(MixedMagnitude([5, 11]), ['ft', 'in'])` combines a mixed magnitude with matching unit names into one `Unit`.
- `Quantity([1, 2, 3], 'm')` (or a `Float64Array`) builds a `QuantityArrayValue` of one shared unit.
- An unsupported combination of operand types throws `TypeError`.

## Examples

### Basic Examples

```ts
String(Quantity(5, 'km')); // => "5 km"
String(Quantity('9.81 m / s^2')); // => "9.81 m / s^2"
```

### Scope

```ts
String(Quantity(MixedMagnitude([5, 11]), ['ft', 'in'])); // => "71 in"
String(Quantity([1, 2, 3], 'm')); // => 'QuantityArray([1, 2, 3], "m")'
QuantityMagnitude(Quantity('5 km'), 'm'); // => 5000
```

## See Also

[`QuantityArray`](QuantityArray.md), [`QuantityMagnitude`](QuantityMagnitude.md), and [`isUnit`](../../factory-substrate/c-r/isUnit.md).
