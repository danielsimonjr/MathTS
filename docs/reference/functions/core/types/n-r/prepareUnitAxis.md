# prepareUnitAxis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-systems.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
prepareUnitAxis(values: readonly (number | UnitInstance)[] | Float64Array | QuantitySeriesLike, targetUnit?: string): PreparedUnitAxis
```

**See Also:** [`checkUnits`](../a-f/checkUnits.md) · [`findUnits`](../a-f/findUnits.md) · [`getUnitSystem`](../g-m/getUnitSystem.md) · [`newUnitSystem`](newUnitSystem.md) · [`removeUnit`](removeUnit.md) · [`removeUnitSystem`](removeUnitSystem.md) · [`separateUnits`](../s-v/separateUnits.md) · [`setUnitSystem`](../s-v/setUnitSystem.md)
<!-- END GENERATED -->

Prepare a series of quantities for plotting with a unit-aware axis.

## Details

- The input may be an array of `Unit`s, plain numbers, a `Float64Array`, or a `QuantityArray`.
- Unit-bearing series convert every element into `targetUnit`, or the first element's display unit when omitted; plain series pass through with the optional axis unit recorded.
- The result carries the numeric `values`, the resolved `unit` string (or `null` when unitless), and `formatLabel(baseLabel?)`, which appends `(unit)` to a label.
- Mixing bare numbers with `Unit` elements on one axis throws `DimensionMismatchError`; a non-iterable input throws `TypeError`.

## Examples

### Basic Examples

```ts
prepareUnitAxis([Quantity(1, 'm'), Quantity(200, 'cm')]).values; // => [1, 2]
prepareUnitAxis([Quantity(1, 'm'), Quantity(200, 'cm')]).unit; // => "m"
```

### Scope

```ts
prepareUnitAxis(QuantityArray([1, 2, 3], 'm'), 'ft').unit; // => "ft"
```

### Properties and Relations

```ts
prepareUnitAxis([Quantity(1, 'm'), Quantity(200, 'cm')]).formatLabel('distance'); // => "distance (m)"
```

## See Also

[`QuantityArray`](QuantityArray.md), [`toUnitSystem`](../s-v/toUnitSystem.md), and [`Quantity`](Quantity.md).
