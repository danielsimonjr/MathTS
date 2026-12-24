# compileScalar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-compile.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-compile.ts)

**Surfaces:** functions export

**Usage**

```ts
compileScalar(node: ScalarNode, options: CompileScalarOptions): CompiledScalar
```

**See Also:** [`compileScalarGradient`](compileScalarGradient.md) · [`compileScalarVariableGradient`](compileScalarVariableGradient.md) · [`evalDiffTreeArray`](evalDiffTreeArray.md)
<!-- END GENERATED -->

Compiles a `ScalarNode` into a column-oriented batch evaluator.

## Details

- Builds a register tape once; `CompiledScalar.evaluate(columns, params?, out?)` runs every row through it with a per-row `valid` mask aligned with `evaluateScalar`. `values[i]` equals `evaluateScalar` for that row when `valid[i]` is `1`, and is `NaN` when the row would throw.
- Bindings: `variables` gives the column order, `parameters` are free constants supplied per call, `constants` are fixed numbers such as `{ pi: Math.PI }`. A name may occur in only one of the three.
- `precision` (64 default, 32, 16) rounds every operation to that IEEE 754 format; the gradient compilers accept only 64. `shareSubexpressions: true` evaluates equal subexpressions once — values are unchanged, it pays for templates with repeated parts.
- `evaluateRow(row, params?)` evaluates one row and throws `ScalarEvalError` when it is non-finite.

## Examples

### Basic Examples

```ts
const c = compileScalar(scalar.op('*', [scalar.symbol('x'), scalar.symbol('x')]), {
  variables: ['x'],
});
[...c.evaluate([new Float64Array([2, 3])]).values]; // => [4, 9]
c.evaluateRow([2]); // => 4
```

### Scope

```ts
const c = compileScalar(scalar.call('ln', scalar.symbol('x')), { variables: ['x'] });
const r = c.evaluate([new Float64Array([1, -1])]);
[...r.valid]; // => [1, 0]
r.values[1]; // => Number.NaN
r.allValid; // => false
```

## See Also

[`compileScalarGradient`](compileScalarGradient.md) adds parameter derivatives, [`evaluateScalar`](evaluateScalar.md) evaluates a single row, and [`scalarDerivative`](../p-s/scalarDerivative.md) differentiates symbolically.
