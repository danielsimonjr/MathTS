# compileScalarVariableGradient

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-compile.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-compile.ts)

**Surfaces:** functions export

**Usage**

```ts
compileScalarVariableGradient(node: ScalarNode, options: CompileScalarGradientOptions): CompiledScalarVariableGradient
```

**See Also:** [`compileScalar`](compileScalar.md) · [`compileScalarGradient`](compileScalarGradient.md) · [`evalDiffTreeArray`](evalDiffTreeArray.md)
<!-- END GENERATED -->

Compiles a `ScalarNode` into a batch evaluator with exact input-variable gradients.

## Details

- Adds one forward-mode autodiff lane per `variables` entry: `grad[r * nVars + v]` is `∂f/∂variables[v]` at row `r`.
- Same validity rule as [`compileScalar`](compileScalar.md): an invalid row stores `NaN` in `values` and every gradient entry for that row.
- No `params` argument is needed when the tree has no parameters; the tape is the same register tape [`compileScalar`](compileScalar.md) builds, so the primal values stay consistent.
- Precision 64 only.

## Examples

### Basic Examples

```ts
const node = scalar.op('+', [
  scalar.op('*', [scalar.symbol('x'), scalar.symbol('y')]),
  scalar.op('^', [scalar.symbol('x'), scalar.number(2)]),
]);
const g = compileScalarVariableGradient(node, { variables: ['x', 'y'] });
const r = g.evaluate([new Float64Array([3]), new Float64Array([2])]);
r.values[0]; // => 15
[...r.grad]; // => [8, 3]
```

## See Also

[`compileScalarGradient`](compileScalarGradient.md) differentiates parameters instead, and [`evalDiffTreeArray`](evalDiffTreeArray.md) wraps this call for the search.
