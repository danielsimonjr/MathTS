# toJaxSource

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-export.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-export.ts)

**Surfaces:** functions export

**Usage**

```ts
toJaxSource(node: ScalarNode, options?: ScalarCodeExportOptions): string
```

**See Also:** [`bindScalarParameters`](../a-f/bindScalarParameters.md) · [`frontToCsv`](../a-f/frontToCsv.md) · [`parseEquationCsv`](../p-s/parseEquationCsv.md) · [`scalarToEquationString`](../p-s/scalarToEquationString.md) · [`sympy2jax`](../p-s/sympy2jax.md) · [`sympy2torch`](../p-s/sympy2torch.md) · [`toJsSource`](toJsSource.md) · [`toOnnxGraph`](toOnnxGraph.md)
<!-- END GENERATED -->

Emits JAX source for a `ScalarNode`.

## Details

- An unwrapped call returns a pure `jnp.*` expression: `jnp.power(x, 2)` for `x^2`. `wrapFunction: true` with `variables` returns a complete `def predict(X, params=None): ...` Python module.
- Parameters are substituted as numbers first; `precision` formats literals; `extraMappings` overrides function names for JAX.
- For an object with expression, module source, variables and parameters together use [`sympy2jax`](../p-s/sympy2jax.md).

## Examples

### Basic Examples

```ts
toJaxSource(scalar.op('^', [scalar.symbol('x'), scalar.number(2)])); // => 'jnp.power(x, 2)'
toJaxSource(scalar.op('*', [scalar.symbol('a'), scalar.symbol('x')]), {
  parameterNames: ['a'],
  parameters: [2],
  variables: ['x'],
  wrapFunction: true,
});
```

## See Also

[`sympy2jax`](../p-s/sympy2jax.md) for the bundle, and [`toTorchSource`](toTorchSource.md) for the PyTorch counterpart.
