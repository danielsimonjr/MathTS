# evalDiffTreeArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-compile.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-compile.ts)

**Surfaces:** functions export

**Usage**

```ts
evalDiffTreeArray(node: ScalarNode, columns: readonly Float64Array[], options: EvalDiffTreeArrayOptions): ScalarBatchResult & { readonly grad: Float64Array }
```

**See Also:** [`compileScalar`](compileScalar.md) · [`compileScalarGradient`](compileScalarGradient.md) · [`compileScalarVariableGradient`](compileScalarVariableGradient.md)
<!-- END GENERATED -->

Batch evaluation with input-variable gradients, as the search's refit helper.

## Details

- Compiles the tree with [`compileScalarVariableGradient`](compileScalarVariableGradient.md) and runs one batch over `columns`.
- With `options.direction` set to a valid 0-based variable index, `grad` has length `nRows` with `grad[r] = ∂f/∂variables[direction]` (SymbolicRegression.jl's `direction`); without it, `grad` is the full row-major gradient over all variables.
- `options.params` supplies parameter values aligned with `options.parameters`.
- Returns `{ values, valid, allValid, grad }`.

## Examples

### Basic Examples

```ts
const node = scalar.op('+', [
  scalar.op('^', [scalar.symbol('x'), scalar.number(2)]),
  scalar.op('*', [scalar.number(3), scalar.symbol('y')]),
]);
const res = evalDiffTreeArray(node, [new Float64Array([2, 4]), new Float64Array([1, 5])], {
  variables: ['x', 'y'],
  direction: 0,
});
res.values[0]; // => 7
[...res.grad]; // => [4, 8]
```

### Properties and Relations

```ts
const node = scalar.op('+', [
  scalar.op('^', [scalar.symbol('x'), scalar.number(2)]),
  scalar.op('*', [scalar.number(3), scalar.symbol('y')]),
]);
const res = evalDiffTreeArray(node, [new Float64Array([2]), new Float64Array([1])], {
  variables: ['x', 'y'],
});
[...res.grad]; // => [4, 3]
```

## See Also

[`compileScalarVariableGradient`](compileScalarVariableGradient.md) is the underlying compiler, and [`fitScalarParameters`](fitScalarParameters.md) fits parameters against columnar data.
