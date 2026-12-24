# isQuantityVariable

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/quantities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/quantities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
isQuantityVariable(value: unknown): value is QuantityVariableValue
```

**See Also:** [`Around`](Around.md) · [`AroundReplace`](AroundReplace.md) · [`IndependentPhysicalQuantity`](IndependentPhysicalQuantity.md) · [`IndependentUnitDimension`](IndependentUnitDimension.md) · [`MeanAround`](../m-s/MeanAround.md) · [`MixedMagnitude`](../m-s/MixedMagnitude.md) · [`NondimensionalizationTransform`](../m-s/NondimensionalizationTransform.md) · [`Quantity`](../m-s/Quantity.md)
<!-- END GENERATED -->

Test whether a value is a `QuantityVariable`.

## Details

- The guard reads the brand tag `isQuantityVariable === true`, which `QuantityVariable` attaches.
- Returns `false` for strings, `Unit` values and other non-branded objects without throwing.

## Examples

### Basic Examples

```ts
isQuantityVariable(QuantityVariable('v', 'Speed')); // => true
```

### Scope

```ts
isQuantityVariable('v'); // => false
isQuantityVariable(Quantity(1, 'm')); // => false
```

## See Also

`QuantityVariable`, `MixedMagnitude`, and `symbolicUnits`.
