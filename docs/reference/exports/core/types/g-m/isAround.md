# isAround

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/quantities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/quantities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
isAround(value: unknown): value is AroundValue
```

**See Also:** [`Around`](../a-f/Around.md) · [`AroundReplace`](../a-f/AroundReplace.md) · [`IndependentPhysicalQuantity`](IndependentPhysicalQuantity.md) · [`IndependentUnitDimension`](IndependentUnitDimension.md) · [`MeanAround`](MeanAround.md) · [`MixedMagnitude`](MixedMagnitude.md) · [`NondimensionalizationTransform`](../n-r/NondimensionalizationTransform.md) · [`Quantity`](../n-r/Quantity.md)
<!-- END GENERATED -->

Test whether a value is an `Around` value.

## Details

- The guard reads the brand tag `isAround === true`, which only `Around` (and factory paths that end in it) attaches.
- A plain object with the tag set by hand is accepted, because the value objects are frozen brand-tagged records rather than class instances.
- Returns `false` for non-objects and for `null` without throwing.

## Examples

### Basic Examples

```ts
isAround(Around(1, 0.05)); // => true
isAround(1.05); // => false
```

### Scope

```ts
isAround({ value: 1 }); // => false
isAround(null); // => false
```

## See Also

[`Around`](../a-f/Around.md), [`isVectorAround`](isVectorAround.md), and [`MeanAround`](MeanAround.md).
