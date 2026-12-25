# getUnitRow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-table.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-table.ts)

**Surfaces:** package root

**Usage**

```ts
getUnitRow(name: string): UnitRow | undefined
```

**See Also:** [`getUnitPrefix`](getUnitPrefix.md) · [`namedExactScale`](../m-q/namedExactScale.md) · [`readUnitScale`](../r-u/readUnitScale.md) · [`unitPrefixExactScale`](../r-u/unitPrefixExactScale.md) · [`unitRowExactOffset`](../r-u/unitRowExactOffset.md) · [`unitRowExactScale`](../r-u/unitRowExactScale.md) · [`unitRowValue`](../r-u/unitRowValue.md)
<!-- END GENERATED -->

The unit-table row of a built-in unit name or alias.

## Details

- `getUnitRow(name)` reads the built-in unit table under `name`, or the alias table: a spelling such as `feet` names the same row as `foot`, with the same scale, dimension and prefix set.
- Each row carries `base` (the base-dimension key), `prefixes` (the prefix-set key) and `scale` (the exact scale expression). Lookups read own properties only, so a name like `__proto__` cannot read off the prototype.
- An unknown name returns `undefined`.

## Examples

### Basic Examples

```ts
getUnitRow('mile').scale; // => "mile"
getUnitRow('mile').base; // => "LENGTH"
getUnitRow('furlong').scale; // => "660*foot"
```

## See Also

[`unitRowExactScale`](../r-u/unitRowExactScale.md) rounds nothing and gives the scale exactly., [`unitRowValue`](../r-u/unitRowValue.md) gives the scale as a double., [`getUnitPrefix`](getUnitPrefix.md) looks up a prefix of the row..
