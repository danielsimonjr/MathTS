# str2num

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/strings-expressions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/strings-expressions.ts)

**Surfaces:** functions export

**Usage**

```ts
str2num(str: string): number
```

**See Also:** [`getVariables`](../g/getVariables.md) · [`hasVariables`](../h-1/hasVariables.md) · [`num2str`](../n-2/num2str.md) · [`search`](../s-1/search.md) · [`str2vec`](str2vec.md) · [`strConcat`](strConcat.md) · [`strlen`](strlen.md) · [`substr`](../s-3/substr.md)
<!-- END GENERATED -->

Parse a numeric string to a `number`, throwing on blank or non-numeric input (PTC Mathcad [`str2num`](str2num.md)).

## Details

- `s` — Numeric string; whitespace is trimmed.
- Supports decimals, scientific notation, `±Infinity` / `±Inf`, and `NaN`. Blank or non-numeric strings throw `RangeError`.

## Examples

### Basic Examples

```ts
str2num('2.5'); // => 2.5
```

## See Also

[[`num2str`](../n-2/num2str.md)](../n-2/num2str.md) is the inverse conversion.
