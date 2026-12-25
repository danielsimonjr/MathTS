# isIndependentPhysicalQuantity

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/quantities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/quantities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
isIndependentPhysicalQuantity(value: unknown): value is IndependentPhysicalQuantityValue
```

**See Also:** [`Around`](../a-f/Around.md) · [`AroundReplace`](../a-f/AroundReplace.md) · [`IndependentPhysicalQuantity`](IndependentPhysicalQuantity.md) · [`IndependentUnitDimension`](IndependentUnitDimension.md) · [`MeanAround`](../m-q/MeanAround.md) · [`MixedMagnitude`](../m-q/MixedMagnitude.md) · [`NondimensionalizationTransform`](../m-q/NondimensionalizationTransform.md) · [`Quantity`](../m-q/Quantity.md)
<!-- END GENERATED -->

Test whether a value is an independent physical quantity.

## Details

- The guard reads the brand tag `isIndependentPhysicalQuantity === true`, which `IndependentPhysicalQuantity` attaches.
- Returns `false` for strings, `QuantityVariable` values and non-objects without throwing.

## Examples

### Basic Examples

```ts
isIndependentPhysicalQuantity(IndependentPhysicalQuantity('Currency')); // => true
```

### Scope

```ts
isIndependentPhysicalQuantity('Currency'); // => false
isIndependentPhysicalQuantity(QuantityVariable('m', 'Money')); // => false
```

## See Also

`IndependentPhysicalQuantity`, `isIndependentUnitDimension`, and `QuantityVariable`.
