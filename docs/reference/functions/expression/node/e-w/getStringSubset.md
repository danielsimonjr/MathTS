# getStringSubset

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-expression`](https://www.npmjs.com/package/@danielsimonjr/mathts-expression)

**Source:** [`expression/src/node/subset/stringSubset.ts`](https://github.com/danielsimonjr/MathTS/blob/main/expression/src/node/subset/stringSubset.ts)

**Surfaces:** package root

**Usage**

```ts
getStringSubset(str: string, index: IndexLike, invalidIndexMessage?: string): string
```

**See Also:** [`setStringSubset`](setStringSubset.md)
<!-- END GENERATED -->

Read the characters of a string at the positions an Index selects.

## Details

- Positions are 0-based integers. `index(2)` reads `'abcd'` at position 2 and returns `'c'`; an empty Index (an `index('')`) returns `''`.
- The index must be `Index`-shaped (or an `Index` itself); anything else throws `TypeError` with a message the caller can replace through the `invalidIndexMessage` argument (the `subset` function passes its own text).
- The index must be one-dimensional (`DimensionError` for a wider one) and inside the string. A multi-position index lists every position in order, so `range(1, 3)` gives positions 1 and 2 of `'abcde'` → `'bc'`.
- This backs the string path of `subset`: a string with an Index reads its characters.

## Examples

### Basic Examples

```ts
getStringSubset('abcd', index(2)); // => 'c'
getStringSubset('abcde', index(range(1, 3))); // => 'bc'
getStringSubset('abcd', index('')); // => ''
```

## See Also

[`setStringSubset`](setStringSubset.md) writes the positions this reads.
