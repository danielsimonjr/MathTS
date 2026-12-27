# scalarToEquationString

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-export.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-export.ts)

**Surfaces:** functions export

**Usage**

```ts
scalarToEquationString(node: ScalarNode, options?: ScalarFormatOptions): string
```

**See Also:** [`bindScalarParameters`](../a-f/bindScalarParameters.md) · [`frontToCsv`](../a-f/frontToCsv.md) · [`parseEquationCsv`](parseEquationCsv.md) · [`sympy2jax`](sympy2jax.md) · [`sympy2torch`](sympy2torch.md) · [`toJaxSource`](../t-z/toJaxSource.md) · [`toJsSource`](../t-z/toJsSource.md) · [`toOnnxGraph`](../t-z/toOnnxGraph.md)
<!-- END GENERATED -->

Renders a `ScalarNode` as a plain infix equation string.

## Details

- Output is deterministic: operators print parenthesized `(a op b)`, unary calls print `fn(arg)`, and the lowered name is used (`ln` prints as `log`).
- `options.precision` (integer `1..100`) round-formats numeric literals to that many significant digits; omitted, literals print with their exact JS spelling.
- `options.parameterNames` and `options.parameters` bind fitted parameters to numbers on the way, and `options.extraMappings` overrides operator names, as on the other formatters.
- The tree is validated through `scalar.from(...)` first, so a malformed tree throws instead of printing a corrupt string.

## Examples

### Basic Examples

```ts
scalarToEquationString(scalar.op('*', [scalar.symbol('x'), scalar.number(2)])); // => '(x * 2)'
scalarToEquationString(scalar.op('*', [scalar.symbol('x'), scalar.number(2)]), { precision: 6 }); // => '(x * 2.00000)'
const node = scalar.op('+', [scalar.symbol('a'), scalar.symbol('x')]);
scalarToEquationString(node, { parameterNames: ['a'], parameters: [5] }); // => '(5 + x)'
```

## See Also

[`toJsSource`](../t-z/toJsSource.md), [`toSympySource`](../t-z/toSympySource.md), [`toJaxSource`](../t-z/toJaxSource.md) and [`toTorchSource`](../t-z/toTorchSource.md) for target-language code, and [`bindScalarParameters`](../a-f/bindScalarParameters.md).
