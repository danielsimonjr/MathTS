# getUnitPrefix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-table.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-table.ts)

**Surfaces:** package root

**Usage**

```ts
getUnitPrefix(unit: string, name: string): UnitPrefix | undefined
```

**See Also:** [`getUnitRow`](getUnitRow.md) · [`namedExactScale`](../m-q/namedExactScale.md) · [`readUnitScale`](../r-u/readUnitScale.md) · [`unitPrefixExactScale`](../r-u/unitPrefixExactScale.md) · [`unitRowExactOffset`](../r-u/unitRowExactOffset.md) · [`unitRowExactScale`](../r-u/unitRowExactScale.md) · [`unitRowValue`](../r-u/unitRowValue.md)
<!-- END GENERATED -->

Look up a prefix in the set a unit takes.

## Details

- `getUnitPrefix(unit, name)` returns the `UnitPrefix` (`{ radix, power, scientific }`) of the prefix `name` in the prefix set of the built-in unit `unit`.
- The set belongs to the row: `meter` takes the long set, so `'meter'` + `'kilo'` resolves while `'meter'` + `'k'` does not, and `m` takes the short set, so `'m'` + `'k'` resolves.
- The empty name `''` is the unprefixed unit; a unit that takes no prefixes (`inch`) resolves nothing.
- An unknown unit or an unknown prefix name returns `undefined`.
- `scientific: false` marks a prefix (da, h, d, c) that automatic prefix selection may not pick.

## Options

- None.

## Examples

### Basic Examples

```ts
getUnitPrefix('meter', 'kilo'); // => { radix: 10, power: 3, scientific: true }
getUnitPrefix('m', 'k'); // => { radix: 10, power: 3, scientific: true }
```

### Properties & Relations

```ts
getUnitPrefix('inch', 'kilo') === undefined; // => true
```

## See Also

[`unitPrefixExactScale`](../r-u/unitPrefixExactScale.md) turns the result into an exact scale, and [`getUnitRow`](getUnitRow.md) reads the row the prefix set comes from.
