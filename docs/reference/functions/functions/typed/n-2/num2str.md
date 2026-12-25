# num2str

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/strings-expressions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/strings-expressions.ts)

**Surfaces:** functions export

**Usage**

```ts
num2str(x: Num2StrInput, precision?: number): string
```

**See Also:** [`getVariables`](../g/getVariables.md) · [`hasVariables`](../h-1/hasVariables.md) · [`search`](../s-1/search.md) · [`str2num`](../s-2/str2num.md) · [`str2vec`](../s-2/str2vec.md) · [`strConcat`](../s-2/strConcat.md) · [`strlen`](../s-2/strlen.md) · [`substr`](../s-3/substr.md)
<!-- END GENERATED -->

Convert a numeric scalar to its string representation (PTC Mathcad / MATLAB [`num2str`](num2str.md)).

## Details

- `x` — `number`, bigint, `BigNumber`, `Fraction`, or `Complex`.
- [`precision`](../../../core/numeric/a-s/precision.md) — Optional significant-digit precision.

## Examples

### Basic Examples

```ts
num2str(3.14); // => '3.14'
```

## See Also

[[`str2num`](../s-2/str2num.md)](../s-2/str2num.md) is the inverse conversion.
