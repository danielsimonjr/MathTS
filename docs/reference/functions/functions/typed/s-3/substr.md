# substr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/strings-expressions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/strings-expressions.ts)

**Surfaces:** functions export

**Usage**

```ts
substr(str: string, start: number, count: number): string
```

**See Also:** [`getVariables`](../g/getVariables.md) · [`hasVariables`](../h-1/hasVariables.md) · [`num2str`](../n-2/num2str.md) · [`search`](../s-1/search.md) · [`str2num`](../s-2/str2num.md) · [`str2vec`](../s-2/str2vec.md) · [`strConcat`](../s-2/strConcat.md) · [`strlen`](../s-2/strlen.md)
<!-- END GENERATED -->

Substring of `str` at 0-based `start` with length `count` (PTC Mathcad [`substr`](substr.md)).

## Details

- `S` — Input string.
- `m`, `n` — 0-based start index and length.

## Examples

### Basic Examples

```ts
substr('abcdef', 1, 3); // => 'bcd'
```

## See Also

[[`search`](../s-1/search.md)](../s-1/search.md) locates a substring.
