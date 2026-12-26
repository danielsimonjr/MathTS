# getPrefix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/unit-prefixes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/unit-prefixes.ts)

**Surfaces:** package root

**Usage**

```ts
getPrefix(name: string): number | undefined
```

<!-- END GENERATED -->

Look up one SI prefix multiplier.

## Details

- `getPrefix(name)` returns the multiplier of the short prefix `name` as a number — `k` is 1000, `µ` (also spelled `u`) is 1e-6, `Q` is 1e30.
- The table covers the full SI range q through Q plus the ASCII and Unicode micro spellings.
- An unknown name returns `undefined`, which a caller reads as not-a-prefix.

## Options

- None.

## Examples

### Basic Examples

```ts
getPrefix('k'); // => 1000
getPrefix('µ'); // => 1e-6
getPrefix('zz') === undefined; // => true
```

## See Also

[`getUnitPrefix`](getUnitPrefix.md) asks which prefixes a given unit takes, and [`toBest`](../../../functions/typed/t-1/toBest.md)-style selection uses the [`getUnitRow`](getUnitRow.md) table.
