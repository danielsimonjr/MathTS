# isIndependentUnitDimension

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/quantities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/quantities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
isIndependentUnitDimension(value: unknown): value is IndependentUnitDimensionValue
```

**See Also:** [`Around`](../a-f/Around.md) · [`AroundReplace`](../a-f/AroundReplace.md) · [`IndependentPhysicalQuantity`](IndependentPhysicalQuantity.md) · [`IndependentUnitDimension`](IndependentUnitDimension.md) · [`MeanAround`](MeanAround.md) · [`MixedMagnitude`](MixedMagnitude.md) · [`NondimensionalizationTransform`](../n-r/NondimensionalizationTransform.md) · [`Quantity`](../n-r/Quantity.md)
<!-- END GENERATED -->

Test whether a value is an independent unit dimension.

## Details

- The guard reads the brand tag `isIndependentUnitDimension === true`, which `IndependentUnitDimension` attaches.
- Returns `false` for strings, dimension pair arrays, and non-objects without throwing.

## Examples

### Basic Examples

```ts
isIndependentUnitDimension(IndependentUnitDimension('MoneyUnit')); // => true
```

### Scope

```ts
isIndependentUnitDimension('MoneyUnit'); // => false
isIndependentUnitDimension({ dimensions: [] }); // => false
```

## See Also

[`IndependentUnitDimension`](IndependentUnitDimension.md), [`IndependentPhysicalQuantity`](IndependentPhysicalQuantity.md), and [`isQuantityVariable`](isQuantityVariable.md).
