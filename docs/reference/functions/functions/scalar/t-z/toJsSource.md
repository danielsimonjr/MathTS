# toJsSource

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-export.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-export.ts)

**Surfaces:** functions export

**Usage**

```ts
toJsSource(node: ScalarNode, options?: ScalarCodeExportOptions): string
```

**See Also:** [`bindScalarParameters`](../a-f/bindScalarParameters.md) · [`frontToCsv`](../a-f/frontToCsv.md) · [`parseEquationCsv`](../p-s/parseEquationCsv.md) · [`scalarToEquationString`](../p-s/scalarToEquationString.md) · [`sympy2jax`](../p-s/sympy2jax.md) · [`sympy2torch`](../p-s/sympy2torch.md) · [`toJaxSource`](toJaxSource.md) · [`toOnnxGraph`](toOnnxGraph.md)
<!-- END GENERATED -->

Emits JavaScript source for a `ScalarNode`.

## Details

- An unwrapped call returns the expression body: `Math.pow(x, 2)` for `x^2`. `wrapFunction: true` with `variables` wraps it as `export function <functionName ?? 'predict'>(...) { return ...; }`.
- Parameters are substituted as numbers through [`bindScalarParameters`](../a-f/bindScalarParameters.md) before emission; `precision` formats literals, `extraMappings` renames functions for the target.
- The module never calls `eval` or `new Function`, and `@danielsimonjr/mathts-functions` stays fully browser-safe, so the output is plain source text.
- `variables` gives the argument order of the wrapped function.

## Examples

### Basic Examples

```ts
toJsSource(scalar.op('^', [scalar.symbol('x'), scalar.number(2)])); // => 'Math.pow(x, 2)'
toJsSource(scalar.op('+', [scalar.symbol('x'), scalar.number(1)]), {
  wrapFunction: true,
  variables: ['x'],
}); // => 'export function predict(x) {\n  return (x + 1);\n}'
```

## See Also

[`toSympySource`](toSympySource.md), [`toJaxSource`](toJaxSource.md), and [`toTorchSource`](toTorchSource.md) for the other code targets.
