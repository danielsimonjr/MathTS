# setUnitSystem

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-systems.ts)

**Surfaces:** functions export

**Usage**

```ts
setUnitSystem(name: string): void
```

**See Also:** [`checkUnits`](../a-f/checkUnits.md) · [`findUnits`](../a-f/findUnits.md) · [`getUnitSystem`](../g-m/getUnitSystem.md) · [`newUnitSystem`](../n-r/newUnitSystem.md) · [`prepareUnitAxis`](../n-r/prepareUnitAxis.md) · [`removeUnit`](../n-r/removeUnit.md) · [`removeUnitSystem`](../n-r/removeUnitSystem.md) · [`separateUnits`](separateUnits.md)
<!-- END GENERATED -->

Select the active unit system.

## Details

- Accepts the built-in names (`'si'`, `'cgs'`, `'us'`, `'mks'`, `'uscs'`, `'auto'`), case-insensitive aliases (`'SI'`, `'Metric'`, `'Imperial'`), and custom systems registered with `newUnitSystem`.
- The choice is session-wide state used by `Unit` result simplification.
- A non-string name throws `TypeError`; an unknown system throws `RangeError`.

## Examples

### Basic Examples

```ts
setUnitSystem('us');
getUnitSystem(); // => "us"
setUnitSystem('auto');
getUnitSystem(); // => "auto"
```

## See Also

[`getUnitSystem`](../g-m/getUnitSystem.md), [`toUnitSystem`](toUnitSystem.md), and [`unitSystems`](unitSystems.md).
