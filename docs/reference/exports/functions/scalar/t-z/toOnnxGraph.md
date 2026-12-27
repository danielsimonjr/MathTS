# toOnnxGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-export.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-export.ts)

**Surfaces:** functions export

**Usage**

```ts
toOnnxGraph(node: ScalarNode, options?: ScalarGraphExportOptions): OnnxGraphDescriptor
```

**See Also:** [`bindScalarParameters`](../a-f/bindScalarParameters.md) · [`frontToCsv`](../a-f/frontToCsv.md) · [`parseEquationCsv`](../p-s/parseEquationCsv.md) · [`scalarToEquationString`](../p-s/scalarToEquationString.md) · [`sympy2jax`](../p-s/sympy2jax.md) · [`sympy2torch`](../p-s/sympy2torch.md) · [`toJaxSource`](toJaxSource.md) · [`toJsSource`](toJsSource.md)
<!-- END GENERATED -->

Exports a `ScalarNode` as an ONNX graph model IR descriptor.

## Details

- Returns a plain JSON-serializable ONNX `ModelProto`-shaped descriptor: `nodes` carry `opType` (`Mul`, `Add`, ...), inputs become `input` entries, numeric literals become double-precision `initializer`s.
- `options.variables` overrides the input order; the default is the tree's remaining symbols after parameter binding. `options.parameterNames`/`options.parameters` fold parameters into initializers.
- `log10(x)` and `log2(x)` are computed as division by the constant `ln(10)` and `ln(2)` rather than requiring custom ONNX ops.
- The ONNX counterpart of [`toTensorFlowGraph`](toTensorFlowGraph.md); both outputs are pure data.

## Examples

### Basic Examples

```ts
const g = toOnnxGraph(scalar.op('*', [scalar.symbol('x'), scalar.number(2)]));
g.nodes.map((n) => n.opType).join(','); // => 'Mul'
g.irVersion; // => 9
const g2 = toOnnxGraph(scalar.op('+', [scalar.symbol('x'), scalar.number(1)]));
g2.nodes.map((n) => n.opType).join(','); // => 'Add'
```

## See Also

[`toTensorFlowGraph`](toTensorFlowGraph.md) for the TF.js descriptor, and [`toJsSource`](toJsSource.md) for text export.
