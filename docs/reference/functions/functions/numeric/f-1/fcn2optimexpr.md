# fcn2optimexpr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optim-problem/optim-expression.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optim-problem/optim-expression.ts)

**Surfaces:** functions export

**Usage**

```ts
fcn2optimexpr(fcn: (...args: never[]) => NestedNumbers, inputs: readonly ExpressionOperand[], options: Fcn2optimexprOptions = {}): OptimizationExpression
```

**See Also:** [`optimconstr`](../o/optimconstr.md) · [`optimeq`](../o/optimeq.md) · [`optimexpr`](../o/optimexpr.md) · [`optimineq`](../o/optimineq.md) · [`optimvar`](../o/optimvar.md)
<!-- END GENERATED -->

Turn a function of numbers into an optimization expression (MATLAB `fcn2optimexpr`).

## Details

- `fcn2optimexpr(fcn, inputs, options?)` wraps the numeric function `fcn` into an expression over optimization variables; the solver treats the wrapper as a black box and differentiates it with central differences.
- `inputs` holds expressions, variables or numbers, one argument per formals of `fcn`; `options.outputSize` (default scalar) declares a vector result.
- Evaluating the wrap throws a `RangeError` when the function returns a size different from the declared one.

## Examples

### Basic Examples

```ts
const x = optimvar('x', 2);
const e = fcn2optimexpr((v) => Math.hypot(v[0], v[1]), [x]);
e.evaluate({ x: [3, 4] }); // => 5
```

## See Also

[`optimvar`](../o/optimvar.md) declares the inputs, and [`optimproblem`](../o/optimproblem.md) assembles the expressions into a program.
