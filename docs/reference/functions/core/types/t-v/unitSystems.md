# unitSystems

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-systems.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
unitSystems(): string[]
```

**See Also:** [`checkUnits`](../a-l/checkUnits.md) · [`findUnits`](../a-l/findUnits.md) · [`getUnitSystem`](../a-l/getUnitSystem.md) · [`newUnitSystem`](../m-s/newUnitSystem.md) · [`prepareUnitAxis`](../m-s/prepareUnitAxis.md) · [`removeUnit`](../m-s/removeUnit.md) · [`removeUnitSystem`](../m-s/removeUnitSystem.md) · [`separateUnits`](../m-s/separateUnits.md)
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

`getUnitSystem`, `newUnitSystem`, and `toUnitSystem`.
