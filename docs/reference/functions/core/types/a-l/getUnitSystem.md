# getUnitSystem

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-systems.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
getUnitSystem(): string
```

**See Also:** [`checkUnits`](checkUnits.md) · [`findUnits`](findUnits.md) · [`newUnitSystem`](../m-s/newUnitSystem.md) · [`prepareUnitAxis`](../m-s/prepareUnitAxis.md) · [`removeUnit`](../m-s/removeUnit.md) · [`removeUnitSystem`](../m-s/removeUnitSystem.md) · [`separateUnits`](../m-s/separateUnits.md) · [`setUnitSystem`](../m-s/setUnitSystem.md)
<!-- END GENERATED -->

Return the name of the active unit system.

## Details

- The active system controls automatic simplification of `Unit` results; the default is `'auto'`.
- The value is session-wide state; change it with `setUnitSystem`.
- Aliases of a system name are not returned: reading gives the canonical registered name.

## Examples

### Basic Examples

```ts
getUnitSystem(); // => "auto"
```

### Scope

```ts
setUnitSystem('us');
getUnitSystem(); // => "us"
setUnitSystem('auto');
getUnitSystem(); // => "auto"
```

## See Also

`setUnitSystem`, `unitSystems`, and `toUnitSystem`.
