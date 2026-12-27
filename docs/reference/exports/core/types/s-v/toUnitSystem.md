# toUnitSystem

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-systems.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
toUnitSystem(value: UnitInstance | string, systemName: string): UnitInstance
```

**See Also:** [`checkUnits`](../a-f/checkUnits.md) · [`findUnits`](../a-f/findUnits.md) · [`getUnitSystem`](../g-m/getUnitSystem.md) · [`newUnitSystem`](../n-r/newUnitSystem.md) · [`prepareUnitAxis`](../n-r/prepareUnitAxis.md) · [`removeUnit`](../n-r/removeUnit.md) · [`removeUnitSystem`](../n-r/removeUnitSystem.md) · [`separateUnits`](separateUnits.md)
<!-- END GENERATED -->

Convert a quantity into the canonical units of a named unit system.

## Details

- The system may be built-in (`'si'`, `'cgs'`, `'us'`, `'mks'`, `'uscs'`, `'auto'`), an alias (`'Imperial'`), or a custom system from `newUnitSystem`; the conversion does not change the active system.
- A direct match on the unit's dimension gives the system's display unit; a compound dimension is built as the product of the system's base units.
- Dimensionless values pass through unchanged. The result keeps the magnitude: `1 m` in `'us'` is `3.2808398950131235 ft`.
- An unknown system throws `RangeError`; an invalid unit input throws `TypeError`.

## Examples

### Basic Examples

```ts
String(toUnitSystem(Quantity(1, 'm'), 'us')); // => "3.2808398950131235 ft"
```

### Scope

```ts
String(toUnitSystem('1 mi', 'si')); // => "1609.344 m"
```

## See Also

[`toSI`](toSI.md), [`setUnitSystem`](setUnitSystem.md), and [`unitInfo`](unitInfo.md).
