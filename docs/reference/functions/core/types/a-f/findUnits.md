# findUnits

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-systems.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
findUnits(query?: string | UnitInstance | Dimensions | SiDimensionVector, options?: FindUnitsOptions): string[]
```

**See Also:** [`checkUnits`](checkUnits.md) · [`getUnitSystem`](../g-l/getUnitSystem.md) · [`newUnitSystem`](../m-q/newUnitSystem.md) · [`prepareUnitAxis`](../m-q/prepareUnitAxis.md) · [`removeUnit`](../r-u/removeUnit.md) · [`removeUnitSystem`](../r-u/removeUnitSystem.md) · [`separateUnits`](../r-u/separateUnits.md) · [`setUnitSystem`](../r-u/setUnitSystem.md)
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

`unitInfo`, `getUnitDef`, and `unitSystems`.
