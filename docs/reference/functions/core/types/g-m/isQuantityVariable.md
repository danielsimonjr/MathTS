# isQuantityVariable

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/quantities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/quantities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
isQuantityVariable(value: unknown): value is QuantityVariableValue
```

**See Also:** [`Around`](../a-f/Around.md) · [`AroundReplace`](../a-f/AroundReplace.md) · [`IndependentPhysicalQuantity`](IndependentPhysicalQuantity.md) · [`IndependentUnitDimension`](IndependentUnitDimension.md) · [`MeanAround`](MeanAround.md) · [`MixedMagnitude`](MixedMagnitude.md) · [`NondimensionalizationTransform`](../n-r/NondimensionalizationTransform.md) · [`Quantity`](../n-r/Quantity.md)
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

[`QuantityVariable`](../n-r/QuantityVariable.md), [`MixedMagnitude`](MixedMagnitude.md), and [`symbolicUnits`](../s-v/symbolicUnits.md).
