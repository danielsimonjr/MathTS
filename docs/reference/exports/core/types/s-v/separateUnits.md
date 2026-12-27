# separateUnits

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-systems.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
separateUnits(input: UnitInstance | string | number): SeparatedUnits
```

**See Also:** [`checkUnits`](../a-f/checkUnits.md) · [`findUnits`](../a-f/findUnits.md) · [`getUnitSystem`](../g-m/getUnitSystem.md) · [`newUnitSystem`](../n-r/newUnitSystem.md) · [`prepareUnitAxis`](../n-r/prepareUnitAxis.md) · [`removeUnit`](../n-r/removeUnit.md) · [`removeUnitSystem`](../n-r/removeUnitSystem.md) · [`setUnitSystem`](setUnitSystem.md)
<!-- END GENERATED -->

Separate a quantity into its numeric magnitude and its valueless unit.

## Details

- The result is a frozen `{ value, unit }` pair: `value` is the plain magnitude (`5` for `5 km`), and `unit` is a `Unit` without a value that formats as `km`.
- A plain number returns itself with a dimensionless valueless unit.
- A string input must parse as a quantity (`'5 km'`); anything else throws `TypeError`.

## Examples

### Basic Examples

```ts
separateUnits(Quantity(5, 'km')).value; // => 5
```

### Scope

```ts
String(separateUnits(Quantity(5, 'km')).unit); // => "km"
separateUnits(2.5).value; // => 2.5
```

## See Also

[`Quantity`](../n-r/Quantity.md), [`QuantityUnit`](../n-r/QuantityUnit.md), and [`QuantityArray`](../n-r/QuantityArray.md).
