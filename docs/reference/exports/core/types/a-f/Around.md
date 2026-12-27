# Around

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/quantities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/quantities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
Around(val: number, unc: number | readonly [number, number]): AroundValue<number>
Around(val: UnitInstance, unc: number | readonly [number, number] | UnitInstance): AroundValue<UnitInstance>
```

**See Also:** [`AroundReplace`](AroundReplace.md) · [`IndependentPhysicalQuantity`](../g-m/IndependentPhysicalQuantity.md) · [`IndependentUnitDimension`](../g-m/IndependentUnitDimension.md) · [`MeanAround`](../g-m/MeanAround.md) · [`MixedMagnitude`](../g-m/MixedMagnitude.md) · [`NondimensionalizationTransform`](../n-r/NondimensionalizationTransform.md) · [`Quantity`](../n-r/Quantity.md) · [`QuantityArray`](../n-r/QuantityArray.md)
<!-- END GENERATED -->

Construct an uncertain value `val ± unc` (Wolfram `Around` parity).

## Details

- The value may be a plain number or a `Unit`; the uncertainty may be a non-negative number, a `[minus, plus]` pair, or a compatible `Unit`.
- An asymmetric pair is stored as `lowerUncertainty` and `upperUncertainty`; the single `uncertainty` field is the symmetric value when symmetric, or the mean of the two when asymmetric.
- The value is frozen and carries `valueOf()` and the textual form `(1 ± 0.05)`.
- A negative uncertainty throws `RangeError`; a `Unit` uncertainty on a bare number throws `DimensionMismatchError`; other types throw `TypeError`.

## Examples

### Basic Examples

```ts
String(Around(1, 0.05)); // => "(1 ± 0.05)"
Around(1, 0.05).uncertainty; // => 0.05
```

### Scope

```ts
String(Around(Quantity(10, 'm'), 0.1)); // => "(10 ± 0.1) m"
String(Around(10, [0.2, 0.3])); // => "(10 +0.3/-0.2)"
```

## See Also

[`AroundReplace`](AroundReplace.md), [`MeanAround`](../g-m/MeanAround.md), [`VectorAround`](../s-v/VectorAround.md), and [`isAround`](../g-m/isAround.md).
