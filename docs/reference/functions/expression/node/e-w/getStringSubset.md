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

The characters of a string at the positions an Index names.

## Details

- `getStringSubset(str, index, invalidIndexMessage?)` walks the positions of `index` in source order and joins the characters it finds.
- The index must satisfy the Index shape — an `Index`, or an index object whose prototype carries the `isIndex` marker — otherwise the call throws a `TypeError` whose text is the `invalidIndexMessage` argument, `'Index expected'` by default.
- An empty index returns `''`; the index must be one-dimensional; every position must lie inside the string.
- A scalar index picks one character; the dimension of a range index is walked position by position.

## Examples

### Basic Examples

```ts
getStringSubset('hello world', indexFn([0, 5, 10])); // => 'h d'
getStringSubset('hello', indexFn(2)); // => 'l'
getStringSubset('abcdef', indexFn(range(0, 5, 2))); // => 'ace'
```

## See Also

[`setStringSubset`](setStringSubset.md) writes through an index instead of reading, [`indexFn`](../../../functions/factories/i-l/indexFn.md) builds the index, and [`subset`](../../../functions/factories/s-t/subset.md) reads the same index shape from an array or a matrix.
