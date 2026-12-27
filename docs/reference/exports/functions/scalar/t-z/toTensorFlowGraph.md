# toTensorFlowGraph

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-export.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-export.ts)

**Surfaces:** functions export

**Usage**

```ts
toTensorFlowGraph(node: ScalarNode, options?: ScalarGraphExportOptions): TensorFlowGraphDescriptor
```

**See Also:** [`bindScalarParameters`](../a-f/bindScalarParameters.md) · [`frontToCsv`](../a-f/frontToCsv.md) · [`parseEquationCsv`](../p-s/parseEquationCsv.md) · [`scalarToEquationString`](../p-s/scalarToEquationString.md) · [`sympy2jax`](../p-s/sympy2jax.md) · [`sympy2torch`](../p-s/sympy2torch.md) · [`toJaxSource`](toJaxSource.md) · [`toJsSource`](toJsSource.md)
<!-- END GENERATED -->

Exports a `ScalarNode` as a TF.js graph-model IR descriptor.

## Details

- Returns a plain JSON-serializable object with `format: 'tfjs-graph-model-ir'` and a `nodes` array; inputs become `Placeholder` nodes with `dtype: 'float64'` in `options.variables ??` the tree's remaining symbols.
- Numeric literals become `Const` nodes; operators become the TF.js op classes (`AddV2`, `Mul`, ...); `log10`/`log2` lower to `RealDiv(Log(x), Const(ln(10)))` and the same base-2 form.
- `options.parameterNames` and `options.parameters` fold parameters into constant nodes before export.
- The descriptor is the TF.js analogue of [`toOnnxGraph`](toOnnxGraph.md); both stay free of Node-only imports.

## Examples

### Basic Examples

```ts
const g = toTensorFlowGraph(scalar.op('+', [scalar.symbol('x'), scalar.number(1)]));
g.format; // => 'tfjs-graph-model-ir'
g.nodes.map((n) => n.op).join(','); // => 'Placeholder,Const,AddV2'
```

## See Also

[`toOnnxGraph`](toOnnxGraph.md) for the ONNX counterpart, and [`toJsSource`](toJsSource.md) for text export.
