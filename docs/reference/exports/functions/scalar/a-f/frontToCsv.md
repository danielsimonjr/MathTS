# frontToCsv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-export.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-export.ts)

**Surfaces:** functions export

**Usage**

```ts
frontToCsv(scored: readonly ScoredCandidate<ScalarNode>[], options?: FrontCsvOptions): string
```

**See Also:** [`bindScalarParameters`](bindScalarParameters.md) · [`parseEquationCsv`](../p-s/parseEquationCsv.md) · [`scalarToEquationString`](../p-s/scalarToEquationString.md) · [`sympy2jax`](../p-s/sympy2jax.md) · [`sympy2torch`](../p-s/sympy2torch.md) · [`toJaxSource`](../t-z/toJaxSource.md) · [`toJsSource`](../t-z/toJsSource.md) · [`toOnnxGraph`](../t-z/toOnnxGraph.md)
<!-- END GENERATED -->

Serializes a scored Pareto front into PySR's `Complexity,Loss,Equation` CSV.

## Details

- Input is a `ScoredCandidate<ScalarNode>[]` as [`scoreFront`](../p-s/scoreFront.md) returns; each row writes its complexity, loss and equation string in that order, with the header line first.
- `options.precision` round-formats numeric literals of the equations (integer `1..100`); omitted, exact JS spelling.
- `options.fittedParameters` writes a fourth header column with one bracketed parameter vector per row, aligned with `scored` — a length mismatch throws `RangeError`.
- [`parseEquationCsv`](../p-s/parseEquationCsv.md) is the exact inverse on the three-column form.

## Examples

### Basic Examples

```ts
const front = paretoFront([
  { loss: 2, complexity: 1, item: scalar.op('*', [scalar.symbol('x'), scalar.number(2)]) },
  { loss: 1, complexity: 2, item: scalar.op('+', [scalar.symbol('x'), scalar.number(1)]) },
]);
frontToCsv(scoreFront(front)); // => 'Complexity,Loss,Equation\n1,2,(x * 2)\n2,1,(x + 1)'
```

## See Also

[`parseEquationCsv`](../p-s/parseEquationCsv.md) parses the file back, and [`paretoFront`](../p-s/paretoFront.md) grows the front.
