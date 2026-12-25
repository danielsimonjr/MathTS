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

The prefix `name` in the prefix set of a built-in unit.

## Details

- `getUnitPrefix(unit, name)` reads the prefix set of the unit-table row of `unit` and returns `{ radix, power, scientific }` — the factor is `radix^power` and `scientific` marks whether `toBest` may pick the prefixed spelling.
- The empty name is the unprefixed unit.
- An unknown unit, or a unit that does not take `name`, returns `undefined`.

## Examples

### Basic Examples

```ts
getUnitPrefix('m', 'k'); // => {"radix":10,"power":3,"scientific":true}
getUnitPrefix('B', 'Ki'); // => {"radix":1024,"power":1,"scientific":true}
getUnitPrefix('kg', 'k'); // => undefined
getUnitPrefix('furlong', 'k'); // => undefined
```

## See Also

[`getUnitRow`](getUnitRow.md) gives the whole row., [`unitPrefixExactScale`](../r-u/unitPrefixExactScale.md) gives the prefix factor exactly., [`getPrefix`](getPrefix.md) looks up a bare SI prefix multiplier..
