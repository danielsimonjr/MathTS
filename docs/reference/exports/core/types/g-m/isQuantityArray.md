# isQuantityArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/quantities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/quantities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
isQuantityArray(value: unknown): value is QuantityArrayValue
```

**See Also:** [`Around`](../a-f/Around.md) · [`AroundReplace`](../a-f/AroundReplace.md) · [`IndependentPhysicalQuantity`](IndependentPhysicalQuantity.md) · [`IndependentUnitDimension`](IndependentUnitDimension.md) · [`MeanAround`](MeanAround.md) · [`MixedMagnitude`](MixedMagnitude.md) · [`NondimensionalizationTransform`](../n-r/NondimensionalizationTransform.md) · [`Quantity`](../n-r/Quantity.md)
<!-- END GENERATED -->

Test whether a value is a `QuantityArray`.

## Details

- The guard reads the brand tag `isQuantityArray === true`, which `QuantityArray` and `Quantity(<array>, unit)` attach.
- Returns `false` for a bare `Unit`, an array of numbers, and non-objects, without throwing.

## Examples

### Basic Examples

```ts
isQuantityArray(QuantityArray([1, 2, 3], 'm')); // => true
```

### Scope

```ts
isQuantityArray(Quantity([1, 2, 3], 'm')); // => true
isQuantityArray(Quantity(1, 'm')); // => false
isQuantityArray([1, 2, 3]); // => false
```

## See Also

[`QuantityArray`](../n-r/QuantityArray.md), [`isQuantityVariable`](isQuantityVariable.md), and [`prepareUnitAxis`](../n-r/prepareUnitAxis.md).
