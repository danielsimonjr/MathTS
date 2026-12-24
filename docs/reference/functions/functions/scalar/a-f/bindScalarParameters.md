# bindScalarParameters

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-export.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-export.ts)

**Surfaces:** functions export

**Usage**

```ts
bindScalarParameters(node: ScalarNode, parameterNames?: readonly string[], parameters?: ArrayLike<number>): ScalarNode
```

**See Also:** [`frontToCsv`](frontToCsv.md) · [`parseEquationCsv`](../p-s/parseEquationCsv.md) · [`scalarToEquationString`](../p-s/scalarToEquationString.md) · [`sympy2jax`](../p-s/sympy2jax.md) · [`sympy2torch`](../p-s/sympy2torch.md) · [`toJaxSource`](../t-z/toJaxSource.md) · [`toJsSource`](../t-z/toJsSource.md) · [`toOnnxGraph`](../t-z/toOnnxGraph.md)
<!-- END GENERATED -->

Replaces parameter symbols of a tree with numeric constants.

## Details

- `bindScalarParameters(node, parameterNames, parameters)` returns a new tree where each symbol named in `parameterNames` becomes the matching number; the input tree is not modified.
- Called without `parameterNames` (or with an empty list) it returns only the validated copy of the node: every builder call validates the tree through `scalar.from(...)` and rejects unknown node kinds.
- A length mismatch between `parameterNames` and `parameters` throws `RangeError`; a symbol that is not listed keeps its place, which is how export helpers bind only the fitted parameters.
- `parameterNames` may be omitted together to get the validation-only pass; pass a list of `[]` or omit both arguments.

## Examples

### Basic Examples

```ts
const node = scalar.op('+', [scalar.symbol('a'), scalar.symbol('x')]);
const out = bindScalarParameters(node, ['a'], [5]);
scalarToEquationString(out); // => '(5 + x)'
scalarToEquationString(node); // => '(a + x)'
```

## See Also

[`scalarToEquationString`](../p-s/scalarToEquationString.md) and the four `to*Source` helpers, which bind parameters on the way.
