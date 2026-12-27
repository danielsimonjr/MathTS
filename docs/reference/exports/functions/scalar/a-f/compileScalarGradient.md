# compileScalarGradient

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-compile.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-compile.ts)

**Surfaces:** functions export

**Usage**

```ts
compileScalarGradient(node: ScalarNode, options: CompileScalarGradientOptions): CompiledScalarGradient
```

**See Also:** [`compileScalar`](compileScalar.md) · [`compileScalarVariableGradient`](compileScalarVariableGradient.md) · [`evalDiffTreeArray`](evalDiffTreeArray.md)
<!-- END GENERATED -->

Compiles a `ScalarNode` into a batch evaluator with exact parameter gradients.

## Details

- Adds one forward-mode autodiff lane per `parameters` name to the [`compileScalar`](compileScalar.md) tape; `grad[r * nParams + p]` is `∂f/∂parameters[p]` at row `r`.
- `'forward'` (default) carries the lanes through the tree; `'reverse'` sweeps back from the result once and wins from about four parameters on; both agree up to rounding. Only precision 64 is accepted.
- An invalid row keeps `values[r] = NaN`, `valid[r] = 0` and fills the row's gradient entries with `NaN`; a non-finite partial leaves the row valid and marks the affected `grad` entries `NaN`.
- `evaluate(columns, params, out?)` accepts `{ values, grad }` output buffers to fill instead of allocating.

## Examples

### Basic Examples

```ts
const node = scalar.op('+', [
  scalar.op('*', [scalar.symbol('a'), scalar.symbol('x')]),
  scalar.symbol('b'),
]);
const g = compileScalarGradient(node, { variables: ['x'], parameters: ['a', 'b'] });
const r = g.evaluate([new Float64Array([3])], [2, -1]);
r.values[0]; // => 5
[...r.grad]; // => [3, 1]
```

### Properties and Relations

```ts
const node = scalar.op('*', [scalar.symbol('x'), scalar.symbol('x')]);
const g = compileScalarGradient(node, { variables: ['x'], parameters: [] });
const r = g.evaluate([new Float64Array([4])]);
r.values[0]; // => 16
r.grad.length; // => 0
```

## See Also

[`compileScalar`](compileScalar.md) for primal-only batches, [`compileScalarVariableGradient`](compileScalarVariableGradient.md) for input-variable derivatives, and [`fitScalarParameters`](fitScalarParameters.md), which consumes these gradients.
