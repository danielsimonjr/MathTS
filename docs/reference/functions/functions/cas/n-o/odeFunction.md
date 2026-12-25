# odeFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/dae-systems/ode-function.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/dae-systems/ode-function.ts)

**Surfaces:** functions export

**Usage**

```ts
odeFunction(equations: string | readonly string[] | OdeVectorField, variables?: string | readonly string[], options?: OdeFunctionOptions): OdeCallback
odeFunction(equations: ReadonlyArray<readonly string[]>, variables: string | readonly string[], options?: OdeFunctionOptions): OdeCallback<number[][]>
odeFunction(equations: string | readonly string[] | ReadonlyArray<readonly string[]> | OdeVectorField, variables?: string | readonly string[], options: OdeFunctionOptions = {}): OdeCallback | OdeCallback<number[][]>
```

**See Also:** [`daeFunction`](../d-1/daeFunction.md) · [`massMatrixForm`](../m/massMatrixForm.md)
<!-- END GENERATED -->

A right-hand-side function of an ODE for the numeric solvers.

## Details

- `odeFunction(equations, variables, options?)` builds a callable `(t, y, ...parameters) => values` from the equations, right-hand sides or vector field; a number comes back for a state with one entry.
- `options.parameters` names the symbols whose values follow the state in a call, and `options.variable` is the independent variable.
- The callable carries `states` and `parameters`.
- Throws a RangeError when the equations do not give the highest derivatives, or a symbol has no value.

## Examples

### Basic Examples

```ts
odeFunction("y'' = -y", ['y'], { variable: 't' })(0.3, [1, 0]); // => [0, -1]
```

## See Also

[`daeFunction`](../d-1/daeFunction.md), [`massMatrixForm`](../m/massMatrixForm.md), [`NDSolve`](NDSolve.md).
