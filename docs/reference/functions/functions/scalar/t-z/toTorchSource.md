# toTorchSource

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-export.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-export.ts)

**Surfaces:** functions export

**Usage**

```ts
toTorchSource(node: ScalarNode, options?: ScalarCodeExportOptions): string
```

**See Also:** [`bindScalarParameters`](../a-f/bindScalarParameters.md) · [`frontToCsv`](../a-f/frontToCsv.md) · [`parseEquationCsv`](../p-s/parseEquationCsv.md) · [`scalarToEquationString`](../p-s/scalarToEquationString.md) · [`sympy2jax`](../p-s/sympy2jax.md) · [`sympy2torch`](../p-s/sympy2torch.md) · [`toJaxSource`](toJaxSource.md) · [`toJsSource`](toJsSource.md)
<!-- END GENERATED -->

Emits PyTorch source for a `ScalarNode`.

## Details

- An unwrapped call returns a pure `torch.*` expression: `torch.pow(x, 2)` for `x^2`. `wrapFunction: true` returns a complete `torch.nn.Module` subclass source.
- Parameters are bound as numbers first; `precision` formats literals; `extraMappings` overrides function names (PySR `extra_torch_mappings`).
- For an object with expression, module source, variables and parameters together use [`sympy2torch`](../p-s/sympy2torch.md).

## Examples

### Basic Examples

```ts
toTorchSource(scalar.op('^', [scalar.symbol('x'), scalar.number(2)])); // => 'torch.pow(x, 2)'
toTorchSource(scalar.op('+', [scalar.symbol('x'), scalar.number(1)]), {
  wrapFunction: true,
  variables: ['x'],
});
```

## See Also

[`toJaxSource`](toJaxSource.md) for the JAX counterpart and [`sympy2torch`](../p-s/sympy2torch.md) for the bundle.
