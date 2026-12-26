# MeanAround

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/quantities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/quantities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
MeanAround(data: readonly number[] | Float64Array): AroundValue<number>
MeanAround(data: readonly UnitInstance[]): AroundValue<UnitInstance>
MeanAround(data: readonly AroundValue[]): AroundValue
```

**See Also:** [`Around`](../a-f/Around.md) · [`AroundReplace`](../a-f/AroundReplace.md) · [`IndependentPhysicalQuantity`](IndependentPhysicalQuantity.md) · [`IndependentUnitDimension`](IndependentUnitDimension.md) · [`MixedMagnitude`](MixedMagnitude.md) · [`NondimensionalizationTransform`](../n-r/NondimensionalizationTransform.md) · [`Quantity`](../n-r/Quantity.md) · [`QuantityArray`](../n-r/QuantityArray.md)
<!-- END GENERATED -->

Compute a mean with uncertainty (Wolfram `MeanAround` parity).

## Details

- Plain numbers or a `Float64Array` give the sample mean with the standard error of the mean (`s / sqrt(n)`).
- `Unit` values are converted to the first unit; the result is an `Around` of `Unit` mean and `Unit` standard error.
- `Around` values combine by inverse-variance weighting: every finite positive uncertainty contributes weight `1/sigma^2`, and the combined uncertainty is `1 / sqrt(sum(1/sigma^2))`; otherwise the unweighted mean and `sqrt(sum(sigma^2)) / n` apply.
- Mixing `Around` and non-`Around` elements throws `TypeError`; mixing unit and dimensionless values throws `DimensionMismatchError`; an empty input throws `RangeError`.

## Examples

### Basic Examples

```ts
MeanAround([1, 2, 3, 4]).valueOf(); // => 2.5
MeanAround([1, 2, 3, 4]).uncertainty; // => 0.6454972243679028
```

### Scope

```ts
MeanAround([Around(10, 1), Around(10, 3)]).uncertainty; // => 0.9486832980505138
```

## See Also

[`Around`](../a-f/Around.md), [`AroundReplace`](../a-f/AroundReplace.md), and [`isAround`](isAround.md).
