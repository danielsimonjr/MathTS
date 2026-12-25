# getUnitRow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-table.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-table.ts)

**Surfaces:** package root

**Usage**

```ts
getUnitRow(name: string): UnitRow | undefined
```

**See Also:** [`getUnitPrefix`](getUnitPrefix.md) · [`namedExactScale`](../n-r/namedExactScale.md) · [`readUnitScale`](../n-r/readUnitScale.md) · [`unitPrefixExactScale`](../s-v/unitPrefixExactScale.md) · [`unitRowExactOffset`](../s-v/unitRowExactOffset.md) · [`unitRowExactScale`](../s-v/unitRowExactScale.md) · [`unitRowValue`](../s-v/unitRowValue.md)
<!-- END GENERATED -->

Read one built-in unit-table row.

## Details

- `getUnitRow(name)` returns the `UnitRow` of the built-in unit `name` — its base dimension, prefix set, exact scale expression, offset and flags.
- Alias names resolve to their row: the lookup answers for both the canonical key and the alias, so `getUnitRow('in')` returns the `inch` row.
- An unknown name returns `undefined`; a lookup must not read a prototype property, only own keys.
- The row's `scale` is the exact expression the scale readers of this category parse; every double of a row comes from that one expression.

## Options

- None.

## Examples

### Basic Examples

```ts
getUnitRow('psi').base; // => 'PRESSURE'
getUnitRow('inch').scale; // => 'inch'
```

### Properties & Relations

```ts
getUnitRow('nope') === undefined; // => true
```

## See Also

[`unitRowExactScale`](../s-v/unitRowExactScale.md) evaluates the row's scale, [`unitRowValue`](../s-v/unitRowValue.md) rounds it, and [`getUnitPrefix`](getUnitPrefix.md) resolves a prefix in the row's set.
