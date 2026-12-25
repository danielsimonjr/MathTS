# vec2str

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/strings-expressions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/strings-expressions.ts)

**Surfaces:** functions export

**Usage**

```ts
vec2str(vec: ArrayOpsInput): string
```

**See Also:** [`getVariables`](../g/getVariables.md) · [`hasVariables`](../h-1/hasVariables.md) · [`num2str`](../n-2/num2str.md) · [`search`](../s-1/search.md) · [`str2num`](../s-2/str2num.md) · [`str2vec`](../s-2/str2vec.md) · [`strConcat`](../s-2/strConcat.md) · [`strlen`](../s-2/strlen.md)
<!-- END GENERATED -->

Vector of character codes `0..65535` as a string (PTC Mathcad [`vec2str`](vec2str.md)).

## Details

- `v` — 1-D array, TypedArray, or 1-D/row/column matrix or tensor of codes.

## Examples

### Basic Examples

```ts
vec2str([65, 66]); // => 'AB'
```

## See Also

[[`str2vec`](../s-2/str2vec.md)](../s-2/str2vec.md) is the inverse conversion.
