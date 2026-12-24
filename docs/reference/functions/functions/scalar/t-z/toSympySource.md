# toSympySource

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-export.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-export.ts)

**Surfaces:** functions export

**Usage**

```ts
toSympySource(node: ScalarNode, options?: ScalarCodeExportOptions): string
```

**See Also:** [`bindScalarParameters`](../a-f/bindScalarParameters.md) · [`frontToCsv`](../a-f/frontToCsv.md) · [`parseEquationCsv`](../p-s/parseEquationCsv.md) · [`scalarToEquationString`](../p-s/scalarToEquationString.md) · [`sympy2jax`](../p-s/sympy2jax.md) · [`sympy2torch`](../p-s/sympy2torch.md) · [`toJaxSource`](toJaxSource.md) · [`toJsSource`](toJsSource.md)
<!-- END GENERATED -->

Emits SymPy source for a `ScalarNode`.

## Details

- Powers print as `(base ** exp)`; `log10(x)` and `log2(x)` print as `log(x, 10)` and `log(x, 2)` — base-carrying SymPy calls.
- Function names map through the SymPy function table; `extraMappings` overrides them (PySR `extra_sympy_mappings`).
- Parameters are bound as numbers first, `precision` round-formats literals, and the module stays browser-safe (no `eval`).

## Examples

### Basic Examples

```ts
toSympySource(scalar.op('^', [scalar.symbol('x'), scalar.number(2)])); // => '(x ** 2)'
toSympySource(scalar.call('log10', scalar.symbol('x'))); // => 'log(x, 10)'
```

## See Also

[`toJaxSource`](toJaxSource.md) and [`toTorchSource`](toTorchSource.md) for the Python ML targets, and [`sympy2jax`](../p-s/sympy2jax.md) for the JAX bundle.
