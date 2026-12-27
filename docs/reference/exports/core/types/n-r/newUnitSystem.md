# newUnitSystem

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-systems.ts)

**Surfaces:** functions export

**Usage**

```ts
newUnitSystem(name: string, spec: readonly string[] | Readonly<Record<string, string>>, options?: NewUnitSystemOptions): UnitSystemSummary
```

**See Also:** [`checkUnits`](../a-f/checkUnits.md) · [`findUnits`](../a-f/findUnits.md) · [`getUnitSystem`](../g-m/getUnitSystem.md) · [`prepareUnitAxis`](prepareUnitAxis.md) · [`removeUnit`](removeUnit.md) · [`removeUnitSystem`](removeUnitSystem.md) · [`separateUnits`](../s-v/separateUnits.md) · [`setUnitSystem`](../s-v/setUnitSystem.md)
<!-- END GENERATED -->

Register a custom unit system.

## Details

- The spec is either an array of unit strings (each assigned to its own dimension) or a map from dimension keys (`'LENGTH'`, `'MASS'`, dimension aliases accepted) to unit strings.
- Unspecified dimensions inherit from `options.baseSystem` (default `'si'`), so a partial spec still converts every dimension.
- The summary carries `name`, `baseSystem`, and the resolved `units` map.
- A built-in name, an unknown `baseSystem`, an existing name without `options.override`, or a unit whose dimension does not match its key throws.

## Examples

### Basic Examples

```ts
newUnitSystem('mySys', { LENGTH: 'cm', MASS: 'g' }).name; // => "mySys"
```

### Scope

```ts
String(toUnitSystem(Quantity(1, 'm'), 'mySys')); // => "100 cm"
```

## See Also

[`toUnitSystem`](../s-v/toUnitSystem.md), [`removeUnitSystem`](removeUnitSystem.md), and [`unitSystems`](../s-v/unitSystems.md).
