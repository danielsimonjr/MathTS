# MixedMagnitude

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/quantities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/quantities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
MixedMagnitude(values: readonly number[]): MixedMagnitudeValue
```

**See Also:** [`Around`](../a-f/Around.md) · [`AroundReplace`](../a-f/AroundReplace.md) · [`IndependentPhysicalQuantity`](IndependentPhysicalQuantity.md) · [`IndependentUnitDimension`](IndependentUnitDimension.md) · [`MeanAround`](MeanAround.md) · [`NondimensionalizationTransform`](../n-r/NondimensionalizationTransform.md) · [`Quantity`](../n-r/Quantity.md) · [`QuantityArray`](../n-r/QuantityArray.md)
<!-- END GENERATED -->

Construct a mixed-unit magnitude list (Wolfram `MixedMagnitude` parity).

## Details

- Takes a non-empty array of numeric component values, for example `[5, 11]` for `5 ft 11 in`.
- Pair it with unit names through `Quantity(mixed, units)` or the value's own `toUnit(units)`, which adds the magnitudes into a single `Unit` and expresses it in the last unit (`MixedMagnitude([5, 11]).toUnit(['ft', 'in'])` is `71 in`).
- Units of different dimensions throw `DimensionMismatchError`; an empty list or a non-number entry throws.
- The result is frozen; `equals` compares component-wise.

## Examples

### Basic Examples

```ts
String(MixedMagnitude([5, 11])); // => "MixedMagnitude([5, 11])"
String(MixedMagnitude([5, 11]).toUnit(['ft', 'in'])); // => "71 in"
```

### Scope

```ts
MixedMagnitude([5, 11]).equals(MixedMagnitude([5, 11])); // => true
String(Quantity(MixedMagnitude([5, 11]), ['ft', 'in'])); // => "71 in"
```

## See Also

[`Quantity`](../n-r/Quantity.md), [`QuantityMagnitude`](../n-r/QuantityMagnitude.md), and [`separateUnits`](../s-v/separateUnits.md).
