# removeUnit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-systems.ts)

**Surfaces:** functions export

**Usage**

```ts
removeUnit(name: string, options?: RemoveUnitOptions): void
```

**See Also:** [`checkUnits`](../a-f/checkUnits.md) · [`findUnits`](../a-f/findUnits.md) · [`getUnitSystem`](../g-m/getUnitSystem.md) · [`newUnitSystem`](newUnitSystem.md) · [`prepareUnitAxis`](prepareUnitAxis.md) · [`removeUnitSystem`](removeUnitSystem.md) · [`separateUnits`](../s-v/separateUnits.md) · [`setUnitSystem`](../s-v/setUnitSystem.md)
<!-- END GENERATED -->

Remove a user-defined unit from the unit registry.

## Details

- Only units added at runtime (for example through the compat `createUnit`) are removable; a built-in unit throws `RangeError` unless `{ force: true }` is passed.
- The call deletes the unit and its conversions, so parsing that spelling afterwards fails until it is registered again.
- Because a removal is session-wide state, this function is not exercised in a doc-test example.
- A non-string name or an unregistered unit throws `RangeError`.

## See Also

[`newUnitSystem`](newUnitSystem.md), [`unitInfo`](../s-v/unitInfo.md), and [`createCreateUnit`](../../factory-substrate/c-r/createCreateUnit.md).
