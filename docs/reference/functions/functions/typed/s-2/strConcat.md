# strConcat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/strings-expressions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/strings-expressions.ts)

**Surfaces:** functions export

**Usage**

```ts
strConcat(...parts: string[]): string
```

**See Also:** [`getVariables`](../g/getVariables.md) · [`hasVariables`](../h-1/hasVariables.md) · [`num2str`](../n-2/num2str.md) · [`search`](../s-1/search.md) · [`str2num`](str2num.md) · [`str2vec`](str2vec.md) · [`strlen`](strlen.md) · [`substr`](../s-3/substr.md)
<!-- END GENERATED -->

Concatenate two strings (PTC Mathcad `concat`); mathjs matrix `concat` stays untouched.

## Details

- `S1`, `S2` — The two strings to join.

## Examples

### Basic Examples

```ts
strConcat('a', 'b'); // => 'ab'
```

## See Also

[[`substr`](../s-3/substr.md)](../s-3/substr.md) and [[`search`](../s-1/search.md)](../s-1/search.md) navigate strings.
