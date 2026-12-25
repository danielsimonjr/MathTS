# str2vec

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/strings-expressions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/strings-expressions.ts)

**Surfaces:** functions export

**Usage**

```ts
str2vec(str: string): number[]
```

**See Also:** [`getVariables`](../g/getVariables.md) · [`hasVariables`](../h-1/hasVariables.md) · [`num2str`](../n-2/num2str.md) · [`search`](../s-1/search.md) · [`str2num`](str2num.md) · [`strConcat`](strConcat.md) · [`strlen`](strlen.md) · [`substr`](../s-3/substr.md)
<!-- END GENERATED -->

String as a vector of UTF-16 character codes (PTC Mathcad [`str2vec`](str2vec.md)).

## Details

- `S` — Input string.

## Examples

### Basic Examples

```ts
str2vec('AB'); // => [65, 66]
```

## See Also

[[`vec2str`](../u-v/vec2str.md)](../u-v/vec2str.md) is the inverse conversion.
