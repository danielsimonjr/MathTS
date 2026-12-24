# sympy2torch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-export.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-export.ts)

**Surfaces:** functions export

**Usage**

```ts
sympy2torch(node: ScalarNode, options?: ScalarCodeExportOptions): TorchExport
```

**See Also:** [`bindScalarParameters`](../a-f/bindScalarParameters.md) · [`frontToCsv`](../a-f/frontToCsv.md) · [`parseEquationCsv`](parseEquationCsv.md) · [`scalarToEquationString`](scalarToEquationString.md) · [`sympy2jax`](sympy2jax.md) · [`toJaxSource`](../t-z/toJaxSource.md) · [`toJsSource`](../t-z/toJsSource.md) · [`toOnnxGraph`](../t-z/toOnnxGraph.md)
<!-- END GENERATED -->

Export bundle for PyTorch: expression plus wrapped module source in one object.

## Details

- Returns `{ expression, source, variables, parameterNames, parameters }`: `expression` is the pure `torch.*` body, `source` the complete `torch.nn.Module` subclass definition.
- `variables` defaults to the tree's remaining symbols after parameter binding, in symbol order; `options.variables` overrides the order.
- `parameterNames` and `parameters` come from the options and are echoed in the bundle; parameters are bound inside both outputs.
- This is what `SymbolicRegressor.pytorch()` returns internally.

## Examples

### Basic Examples

```ts
const ex = sympy2torch(scalar.op('+', [scalar.symbol('x'), scalar.number(1)]));
ex.expression; // => '(x + 1)'
ex.variables.join(','); // => 'x'
```

## See Also

[`toTorchSource`](../t-z/toTorchSource.md) for each output alone, and [`sympy2jax`](sympy2jax.md) for JAX.
