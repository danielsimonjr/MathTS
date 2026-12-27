# sympy2jax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-export.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-export.ts)

**Surfaces:** functions export

**Usage**

```ts
sympy2jax(node: ScalarNode, options?: ScalarCodeExportOptions): JaxExport
```

**See Also:** [`bindScalarParameters`](../a-f/bindScalarParameters.md) · [`frontToCsv`](../a-f/frontToCsv.md) · [`parseEquationCsv`](parseEquationCsv.md) · [`scalarToEquationString`](scalarToEquationString.md) · [`sympy2torch`](sympy2torch.md) · [`toJaxSource`](../t-z/toJaxSource.md) · [`toJsSource`](../t-z/toJsSource.md) · [`toOnnxGraph`](../t-z/toOnnxGraph.md)
<!-- END GENERATED -->

Export bundle for JAX: expression plus wrapped module source in one object.

## Details

- Returns `{ expression, source, variables, parameterNames, parameters }`: `expression` is the pure `jnp.*` body, `source` the complete `def predict(X, params=None): ...` module starting with `import jax.numpy as jnp`.
- `variables` defaults to the tree's remaining symbols after parameter binding, in symbol order; `options.variables` overrides the order.
- `parameterNames` and `parameters` come from the options and are echoed in the bundle; parameters are bound inside both outputs.
- This is what `SymbolicRegressor.jax()` returns internally.

## Examples

### Basic Examples

```ts
const ex = sympy2jax(scalar.op('*', [scalar.symbol('a'), scalar.symbol('x')]));
ex.expression; // => '(a * x)'
ex.variables.join(','); // => 'a,x'
ex.source.startsWith('import jax.numpy as jnp'); // => true
```

## See Also

[`toJaxSource`](../t-z/toJaxSource.md) for each output alone, and [`sympy2torch`](sympy2torch.md) for PyTorch.
