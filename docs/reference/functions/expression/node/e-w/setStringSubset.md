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

Replaces the characters of a string at the positions an Index names.

## Details

- `setStringSubset(str, index, replacement, defaultValue?)` copies `str` into a character array and writes each character of `replacement` at the matching position of `index`.
- The replacement's length must equal the length of the selection; otherwise the call throws a `DimensionError`.
- Positions past the end of the string extend it. Characters that the jump skips fill with `defaultValue`, a single character, `' '` by default.
- An empty index returns `str` unchanged. The index must be an Index or an index object whose storage the core index helpers read (`_dimensions`); a one-dimensional index only.
- The index mode of `getStringSubset` applies on the read side: an index that fails the Index shape throws a `TypeError` ('Invalid index: must be an Index or Index-like object').

## Examples

### Basic Examples

```ts
setStringSubset('hello', indexFn(0), 'H'); // => 'Hello'
setStringSubset('hello', indexFn([0, 4]), 'H!'); // => 'Hell!'
setStringSubset('abc', indexFn([3, 9]), 'XY'); // => 'abcX     Y'
setStringSubset('abc', indexFn([3, 9]), 'XY', '.'); // => 'abcX.....Y'
```

## See Also

[`getStringSubset`](getStringSubset.md) reads through an index instead of writing, and [`indexFn`](../../../functions/factories/i-l/indexFn.md) builds the index.
