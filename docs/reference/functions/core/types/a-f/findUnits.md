# findUnits

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-systems.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
findUnits(query?: string | UnitInstance | Dimensions | SiDimensionVector, options?: FindUnitsOptions): string[]
```

**See Also:** [`checkUnits`](checkUnits.md) · [`getUnitSystem`](../g-m/getUnitSystem.md) · [`newUnitSystem`](../n-r/newUnitSystem.md) · [`prepareUnitAxis`](../n-r/prepareUnitAxis.md) · [`removeUnit`](../n-r/removeUnit.md) · [`removeUnitSystem`](../n-r/removeUnitSystem.md) · [`separateUnits`](../s-v/separateUnits.md) · [`setUnitSystem`](../s-v/setUnitSystem.md)
<!-- END GENERATED -->

Find registered units matching a dimension query.

## Details

- Without a query (or with `'*'`) the result lists every registered unit name, sorted.
- A query may be a dimension name (`'force'`, `'length'`), a unit expression (`'m/s'`), a `Unit`, a `Dimensions` record, or an exact SI dimension vector.
- `options.system` restricts the result to the units a system designates, including prefixed spellings such as `'cm'`.
- An unsupported query type throws `TypeError`; an unknown `options.system` throws `RangeError`.

## Examples

### Basic Examples

```ts
findUnits('force').slice(0, 3); // => ["N", "dyn", "dyne"]
```

### Scope

```ts
findUnits('length', { system: 'si' }); // => ["m"]
findUnits('*').length > 20; // => true
```

## See Also

[`unitInfo`](../s-v/unitInfo.md), [`getUnitDef`](../g-m/getUnitDef.md), and [`unitSystems`](../s-v/unitSystems.md).
