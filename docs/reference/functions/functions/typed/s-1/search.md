# search

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/strings-expressions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/strings-expressions.ts)

**Surfaces:** functions export

**Usage**

```ts
search(str: string, sub: string, startIndex = 0): number
```

**Aliases:** `strSearch`

**See Also:** [`getVariables`](../g/getVariables.md) · [`hasVariables`](../h-1/hasVariables.md) · [`num2str`](../n-2/num2str.md) · [`str2num`](../s-2/str2num.md) · [`str2vec`](../s-2/str2vec.md) · [`strConcat`](../s-2/strConcat.md) · [`strlen`](../s-2/strlen.md) · [`substr`](../s-3/substr.md)
<!-- END GENERATED -->

First occurrence of a substring from a 0-based start position (PTC Mathcad [`search`](search.md)).

## Details

- `S` — Input string.
- `sub` — Substring to find.
- `m` — Start index; not found or past the end gives `-1`.

## Examples

### Basic Examples

```ts
search('abcdef', 'cd'); // => 2
```

## See Also

[[`substr`](../s-3/substr.md)](../s-3/substr.md) extracts the located range.
