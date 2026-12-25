# hasVariables

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/array-ops/strings-expressions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/array-ops/strings-expressions.ts)

**Surfaces:** functions export

**Usage**

```ts
hasVariables(expr: VariableQueryInput): boolean
```

**See Also:** [`getVariables`](../g/getVariables.md) · [`num2str`](../n-2/num2str.md) · [`search`](../s-1/search.md) · [`str2num`](../s-2/str2num.md) · [`str2vec`](../s-2/str2vec.md) · [`strConcat`](../s-2/strConcat.md) · [`strlen`](../s-2/strlen.md) · [`substr`](../s-3/substr.md)
<!-- END GENERATED -->

Whether an expression string or parsed AST contains at least one free variable.

## Details

- `expr` — Expression string or `MathNode`.

## Examples

### Basic Examples

```ts
hasVariables('2+3'); // => false
hasVariables('x'); // => true
```

## See Also

[`getVariables`](../g/getVariables.md) lists the names.
