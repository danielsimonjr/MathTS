# TargetUnits

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/quantities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/quantities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
TargetUnits(spec: string | UnitInstance): TargetUnitsSpec
TargetUnits(spec: string | UnitInstance, value: UnitInstance | string): UnitInstance
TargetUnits(spec: string | UnitInstance, value: QuantityArrayValue): QuantityArrayValue
```

**See Also:** [`Around`](../a-f/Around.md) · [`AroundReplace`](../a-f/AroundReplace.md) · [`IndependentPhysicalQuantity`](../g-m/IndependentPhysicalQuantity.md) · [`IndependentUnitDimension`](../g-m/IndependentUnitDimension.md) · [`MeanAround`](../g-m/MeanAround.md) · [`MixedMagnitude`](../g-m/MixedMagnitude.md) · [`NondimensionalizationTransform`](../n-r/NondimensionalizationTransform.md) · [`Quantity`](../n-r/Quantity.md)
<!-- END GENERATED -->

Create a target-unit specification, or convert a quantity to it immediately (Wolfram `TargetUnits` parity).

## Details

- Without a value, the result is a frozen spec with `spec`, and `kind` of `'unit'` or `'system'`.
- With a value, the quantity is converted at once: a `Unit` or unit string converts through `.to(spec)`, and a system name (`'SI'`, `'us'`, ...) converts through `toUnitSystem`.
- A `QuantityArray` converts every entry in one pass; the result keeps the container shape.
- An empty or unsupported spec throws `TypeError`; a system name must be a registered unit system.

## Examples

### Basic Examples

```ts
TargetUnits('km/h').kind; // => "unit"
String(TargetUnits('km / h', Quantity(100, 'm / s'))); // => "360 km / h"
```

### Scope

```ts
String(TargetUnits('us', Quantity(1, 'm'))); // => "3.2808398950131235 ft"
TargetUnits('si').kind; // => "system"
```

## See Also

[`toUnitSystem`](toUnitSystem.md), [`Quantity`](../n-r/Quantity.md), and [`unitSystems`](unitSystems.md).
