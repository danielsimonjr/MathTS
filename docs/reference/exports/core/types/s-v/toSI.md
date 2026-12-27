# toSI

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-systems.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
toSI(value: UnitInstance | string): UnitInstance
toSI(value: readonly (UnitInstance | string)[]): UnitInstance[]
```

**See Also:** [`checkUnits`](../a-f/checkUnits.md) · [`findUnits`](../a-f/findUnits.md) · [`getUnitSystem`](../g-m/getUnitSystem.md) · [`newUnitSystem`](../n-r/newUnitSystem.md) · [`prepareUnitAxis`](../n-r/prepareUnitAxis.md) · [`removeUnit`](../n-r/removeUnit.md) · [`removeUnitSystem`](../n-r/removeUnitSystem.md) · [`separateUnits`](separateUnits.md)
<!-- END GENERATED -->

Convert a quantity into SI base units.

## Details

- Accepts a `Unit` instance or a parseable unit string, and an array of them for element-wise conversion.
- The conversion keeps the magnitude and changes only the unit expression: `5 km` becomes `5000 m`.
- An empty or invalid unit string throws; a non-Unit, non-string input throws `TypeError`.

## Examples

### Basic Examples

```ts
String(toSI(Quantity(5, 'km'))); // => "5000 m"
String(toSI('32 degF')); // => "273.15 K"
```

### Scope

```ts
toSI([Quantity(1, 'm'), '5 min']).length; // => 2
```

## See Also

[`toUnitSystem`](toUnitSystem.md), [`QuantityMagnitude`](../n-r/QuantityMagnitude.md), and [`separateUnits`](separateUnits.md).
