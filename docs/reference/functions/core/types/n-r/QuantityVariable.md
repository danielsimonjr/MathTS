# QuantityVariable

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/quantities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/quantities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
QuantityVariable(identifier: string, physicalQuantity: string | IndependentPhysicalQuantityValue): QuantityVariableValue
```

**See Also:** [`Around`](../a-f/Around.md) · [`AroundReplace`](../a-f/AroundReplace.md) · [`IndependentPhysicalQuantity`](../g-m/IndependentPhysicalQuantity.md) · [`IndependentUnitDimension`](../g-m/IndependentUnitDimension.md) · [`MeanAround`](../g-m/MeanAround.md) · [`MixedMagnitude`](../g-m/MixedMagnitude.md) · [`NondimensionalizationTransform`](NondimensionalizationTransform.md) · [`Quantity`](Quantity.md)
<!-- END GENERATED -->

Construct a symbolic physical variable (Wolfram `QuantityVariable` parity).

## Details

- The physical quantity matches the built-in catalog (`Speed`, `Force`, `Energy`, ...) or one of its aliases, case-insensitively.
- An `IndependentPhysicalQuantity` value names the quantity directly; an unrecognized string that parses as a unit expression (for example `'kg / (m s)'`) is accepted and converted to its SI canonical unit.
- The result carries the `identifier`, the canonical physical quantity name, the canonical unit string, and the `[dimensionName, exponent]` pairs.
- An empty identifier, an unknown quantity string that also fails to parse as a unit, or a non-string argument throws.

## Examples

### Basic Examples

```ts
QuantityVariableIdentifier(QuantityVariable('v', 'Speed')); // => "v"
QuantityVariablePhysicalQuantity(QuantityVariable('v', 'Speed')); // => "Speed"
```

### Scope

```ts
QuantityVariableCanonicalUnit(QuantityVariable('F', 'Force')); // => "N"
QuantityVariableDimensions(QuantityVariable('F', 'Force'));
// => [["LengthUnit", 1], ["MassUnit", 1], ["TimeUnit", -2]]
```

## See Also

[`QuantityVariableCanonicalUnit`](QuantityVariableCanonicalUnit.md), [`IndependentPhysicalQuantity`](../g-m/IndependentPhysicalQuantity.md), and [`symbolicUnits`](../s-v/symbolicUnits.md).
