# QuantityMagnitude

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/quantities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/quantities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
QuantityMagnitude(quantity: UnitInstance, targetUnit?: string | UnitInstance): Numeric | null
QuantityMagnitude(quantity: QuantityArrayValue, targetUnit?: string | UnitInstance): number[]
QuantityMagnitude(quantity: readonly UnitInstance[], targetUnit?: string | UnitInstance): (Numeric | null)[]
QuantityMagnitude(quantity: MixedMagnitudeValue): number[]
QuantityMagnitude(quantity: number, targetUnit?: string): number
```

**See Also:** [`Around`](../a-f/Around.md) · [`AroundReplace`](../a-f/AroundReplace.md) · [`IndependentPhysicalQuantity`](../g-m/IndependentPhysicalQuantity.md) · [`IndependentUnitDimension`](../g-m/IndependentUnitDimension.md) · [`MeanAround`](../g-m/MeanAround.md) · [`MixedMagnitude`](../g-m/MixedMagnitude.md) · [`NondimensionalizationTransform`](NondimensionalizationTransform.md) · [`Quantity`](Quantity.md)
<!-- END GENERATED -->

Extract the numeric magnitude of a quantity, optionally after conversion (Wolfram `QuantityMagnitude` parity).

## Details

- A `Unit` returns `toNumeric()` of its own unit, or of `targetUnit` when given.
- A `QuantityArray` returns the magnitudes as `number[]`, converted to `targetUnit` when given.
- A `MixedMagnitude` returns its component values as an array; an array of `Unit`s maps element-wise; a plain `number` passes through unchanged.
- An incompatible `targetUnit` throws `DimensionMismatchError`; an unsupported input throws `TypeError`.

## Examples

### Basic Examples

```ts
QuantityMagnitude(Quantity(5, 'km')); // => 5
QuantityMagnitude(Quantity('2 h'), 'min'); // => 120
```

### Scope

```ts
QuantityMagnitude(QuantityArray([1, 2, 3], 'm'), 'cm'); // => [100, 200, 300]
QuantityMagnitude(MixedMagnitude([5, 11])); // => [5, 11]
```

## See Also

[`Quantity`](Quantity.md), [`QuantityUnit`](QuantityUnit.md), and [`prepareUnitAxis`](prepareUnitAxis.md).
