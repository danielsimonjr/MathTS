# setStringSubset

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/node/subset/stringSubset.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/node/subset/stringSubset.ts)

**Surfaces:** package root

**Usage**

```ts
setStringSubset(str: string, index: IndexLike, replacement: string, defaultValue?: string): string
```

**See Also:** [`getStringSubset`](getStringSubset.md)
<!-- END GENERATED -->

Replace the characters of a string at the positions an Index selects.

## Details

- Writes `replacement` over the selected positions and returns the new string. `index([1, 2])` over `'abcd'` with `'hi'` gives `'ahid'`; `index(0)` with `'x'` gives `'xbcd'`; an empty Index returns the string unchanged.
- The replacement must match the selected length exactly (`DimensionError` for a mismatch; an empty Index never checks it).
- A position past the end of the string extends it: the untouched characters between the old end and the new write default to `defaultValue` (one character, `' '` by default; any other value throws `TypeError`).
- The index must be an `Index`-shaped object that carries its own dimension storage; the plain-object check is stricter than the reader's.

## Examples

### Basic Examples

```ts
setStringSubset('abcd', index([1, 2]), 'hi'); // => 'ahid'
setStringSubset('abcd', index(0), 'x'); // => 'xbcd'
setStringSubset('ab', index(5), '?', '#'); // => 'ab###?'
setStringSubset('abcd', index(''), 'x'); // => 'abcd'
```

## See Also

[`getStringSubset`](getStringSubset.md) reads the positions this writes.
