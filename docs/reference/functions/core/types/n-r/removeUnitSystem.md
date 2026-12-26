# removeUnitSystem

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-systems.ts)

**Surfaces:** functions export

**Usage**

```ts
removeUnitSystem(name: string): void
```

**See Also:** [`checkUnits`](../a-f/checkUnits.md) · [`findUnits`](../a-f/findUnits.md) · [`getUnitSystem`](../g-m/getUnitSystem.md) · [`newUnitSystem`](newUnitSystem.md) · [`prepareUnitAxis`](prepareUnitAxis.md) · [`removeUnit`](removeUnit.md) · [`separateUnits`](../s-v/separateUnits.md) · [`setUnitSystem`](../s-v/setUnitSystem.md)
<!-- END GENERATED -->

Remove a custom unit system.

## Details

- Only systems created with `newUnitSystem` are removable; built-in systems throw `RangeError`.
- If the removed system is active, the active system resets to `'auto'`.
- The system name stops being available to `toUnitSystem` and `setUnitSystem` immediately.
- A non-string name throws `TypeError`; an unregistered name throws `RangeError`.

## Examples

### Basic Examples

```ts
newUnitSystem('tempSys', { LENGTH: 'cm' });
unitSystems().includes('tempSys'); // => true
```

### Scope

```ts
removeUnitSystem('tempSys');
unitSystems().includes('tempSys'); // => false
```

## See Also

[`newUnitSystem`](newUnitSystem.md), [`unitSystems`](../s-v/unitSystems.md), and [`setUnitSystem`](../s-v/setUnitSystem.md).
