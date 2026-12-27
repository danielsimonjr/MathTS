# QuantityArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/quantities.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/quantities.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
QuantityArray(magnitudes: readonly number[] | readonly (readonly number[])[] | Float64Array, unit: string | UnitInstance): QuantityArrayValue
```

**See Also:** [`Around`](../a-f/Around.md) · [`AroundReplace`](../a-f/AroundReplace.md) · [`IndependentPhysicalQuantity`](../g-m/IndependentPhysicalQuantity.md) · [`IndependentUnitDimension`](../g-m/IndependentUnitDimension.md) · [`MeanAround`](../g-m/MeanAround.md) · [`MixedMagnitude`](../g-m/MixedMagnitude.md) · [`NondimensionalizationTransform`](NondimensionalizationTransform.md) · [`Quantity`](Quantity.md)
<!-- END GENERATED -->

Construct a vectorized container of quantities with one shared unit (Wolfram `QuantityArray` parity).

## Details

- Magnitudes may be a flat array, a rectangular 2-D array, or a `Float64Array`; the container records the `shape` and stores a flat list.
- The value is frozen. All conversions build a new container rather than mutating.
- Methods: `to` (converted container), `toNumeric` (plain numbers), `toSI`, `toUnits` (per-element `Unit`s), elementwise `add`/`subtract` with a `QuantityArray` or a scalar `Unit`, `scale`, and the reductions `sum`, `mean`, `min`, `max`.
- A ragged 2-D array throws `RangeError`; non-numeric magnitudes or an unsupported unit type throw `TypeError`.

## Examples

### Basic Examples

```ts
String(QuantityArray([1, 2, 3], 'm')); // => 'QuantityArray([1, 2, 3], "m")'
QuantityArray([1, 2, 3], 'm').toNumeric('ft'); // => [3.2808398950131235, 6.561679790026247, 9.84251968503937]
```

### Scope

```ts
QuantityArray(
  [
    [1, 2],
    [3, 4],
  ],
  'cm'
).shape; // => [2, 2]
String(
  QuantityArray(
    [
      [1, 2],
      [3, 4],
    ],
    'cm'
  ).sum()
); // => "10 cm"
```

## See Also

[`Quantity`](Quantity.md), [`QuantityMagnitude`](QuantityMagnitude.md), and [`prepareUnitAxis`](prepareUnitAxis.md).
