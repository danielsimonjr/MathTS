# isMixedMagnitude

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/quantities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/quantities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
isMixedMagnitude(value: unknown): value is MixedMagnitudeValue
```

**See Also:** [`Around`](../a-f/Around.md) · [`AroundReplace`](../a-f/AroundReplace.md) · [`IndependentPhysicalQuantity`](IndependentPhysicalQuantity.md) · [`IndependentUnitDimension`](IndependentUnitDimension.md) · [`MeanAround`](MeanAround.md) · [`MixedMagnitude`](MixedMagnitude.md) · [`NondimensionalizationTransform`](../n-r/NondimensionalizationTransform.md) · [`Quantity`](../n-r/Quantity.md)
<!-- END GENERATED -->

Test whether a value is a `MixedMagnitude`.

## Details

- The guard reads the brand tag `isMixedMagnitude === true`, which `MixedMagnitude` attaches.
- Returns `false` for plain arrays of numbers, which are not mixed magnitudes until `MixedMagnitude` brands them.

## Examples

### Basic Examples

```ts
isMixedMagnitude(MixedMagnitude([5, 11])); // => true
```

### Scope

```ts
isMixedMagnitude([5, 11]); // => false
isMixedMagnitude(5); // => false
```

## See Also

[`MixedMagnitude`](MixedMagnitude.md), [`isQuantityArray`](isQuantityArray.md), and [`Quantity`](../n-r/Quantity.md).
