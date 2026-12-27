# getVariables

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/strings-expressions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/strings-expressions.ts)

**Surfaces:** functions export

**Usage**

```ts
getVariables(expr: VariableQueryInput): string[]
```

**See Also:** [`hasVariables`](../h-1/hasVariables.md) · [`num2str`](../n-2/num2str.md) · [`search`](../s-1/search.md) · [`str2num`](../s-2/str2num.md) · [`str2vec`](../s-2/str2vec.md) · [`strConcat`](../s-2/strConcat.md) · [`strlen`](../s-2/strlen.md) · [`substr`](../s-3/substr.md)
<!-- END GENERATED -->

Sorted unique free variable names of an expression string or parsed AST.

## Details

- `expr` — Expression string or `MathNode`.
- String literals, number literals, calls, and member accesses are skipped.

## Examples

### Basic Examples

```ts
getVariables('a*x + sin(y)'); // => ['a', 'x', 'y']
```

## See Also

[`hasVariables`](../h-1/hasVariables.md) is the boolean form.
