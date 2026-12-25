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

The multiplier of one SI prefix symbol.

## Details

- `getPrefix(name)` reads the SI prefix table from quecto (`q`, `1e-30`) to quetta (`Q`, `1e30`) and returns the prefix factor as a number.
- Both `u` and the Unicode µ spell the micro prefix.
- A name outside the table returns `undefined`.

## Examples

### Basic Examples

```ts
getPrefix('k'); // => 1000
getPrefix('m'); // => 0.001
getPrefix('Q'); // => 1e30
getPrefix('xx'); // => undefined
```

## See Also

[`getUnitPrefix`](getUnitPrefix.md) looks the prefix up in the set one built-in unit takes., [`unitPrefixExactScale`](../r-u/unitPrefixExactScale.md) gives the prefix factor exactly..
