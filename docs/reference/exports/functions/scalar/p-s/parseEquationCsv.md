# parseEquationCsv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-export.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-export.ts)

**Surfaces:** functions export

**Usage**

```ts
parseEquationCsv(csv: string): EquationCsvRow[]
```

**See Also:** [`bindScalarParameters`](../a-f/bindScalarParameters.md) · [`frontToCsv`](../a-f/frontToCsv.md) · [`scalarToEquationString`](scalarToEquationString.md) · [`sympy2jax`](sympy2jax.md) · [`sympy2torch`](sympy2torch.md) · [`toJaxSource`](../t-z/toJaxSource.md) · [`toJsSource`](../t-z/toJsSource.md) · [`toOnnxGraph`](../t-z/toOnnxGraph.md)
<!-- END GENERATED -->

Parses a PySR `Complexity,Loss,Equation` CSV into structured rows.

## Details

- Returns one `{ complexity, loss, equation }` row per data line, with numbers parsed; `CRLF` line endings and trailing whitespace are normalized, `eval` and `new Function` are never called.
- The header must name the three columns in the `Complexity,Loss,Equation` order; a missing, empty or malformed header or data row throws `RangeError`.
- [`frontToCsv`](../a-f/frontToCsv.md) writes the same format, so the pair round-trips a search hall.

## Examples

### Basic Examples

```ts
const rows = parseEquationCsv('Complexity,Loss,Equation\n1,0.5,2 * x\n2,0.1,x + 1');
rows[0].complexity; // => 1
rows[1].equation; // => 'x + 1'
rows[1].loss; // => 0.1
```

## See Also

[`frontToCsv`](../a-f/frontToCsv.md) writes the format, and [`paretoFront`](paretoFront.md).
