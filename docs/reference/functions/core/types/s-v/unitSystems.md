# unitSystems

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-systems.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
unitSystems(): string[]
```

**See Also:** [`checkUnits`](../a-f/checkUnits.md) · [`findUnits`](../a-f/findUnits.md) · [`getUnitSystem`](../g-m/getUnitSystem.md) · [`newUnitSystem`](../n-r/newUnitSystem.md) · [`prepareUnitAxis`](../n-r/prepareUnitAxis.md) · [`removeUnit`](../n-r/removeUnit.md) · [`removeUnitSystem`](../n-r/removeUnitSystem.md) · [`separateUnits`](separateUnits.md)
<!-- END GENERATED -->

List every registered unit system.

## Details

- Built-in systems are `si`, `cgs`, `us`, `mks`, `uscs`, and `auto`, plus any system added with `newUnitSystem`.
- The list is live: a `newUnitSystem` call extends it, and `removeUnitSystem` drops its name.

## Examples

### Basic Examples

```ts
unitSystems().slice(0, 6); // => ["si", "cgs", "us", "mks", "uscs", "auto"]
unitSystems().includes('si'); // => true
```

## See Also

[`getUnitSystem`](../g-m/getUnitSystem.md), [`newUnitSystem`](../n-r/newUnitSystem.md), and [`toUnitSystem`](toUnitSystem.md).
