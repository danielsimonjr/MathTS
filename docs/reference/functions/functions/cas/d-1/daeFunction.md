# daeFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/dae-systems/ode-function.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/dae-systems/ode-function.ts)

**Surfaces:** functions export

**Usage**

```ts
daeFunction(equations: string | readonly string[], variables: string | readonly string[], options: OdeFunctionOptions = {}): DaeCallback
```

**See Also:** [`massMatrixForm`](../m/massMatrixForm.md) · [`odeFunction`](../n-o/odeFunction.md)
<!-- END GENERATED -->

A residual function of a DAE for the numeric solvers.

## Details

- `daeFunction(equations, variables, options?)` builds a callable `(t, y, yp, ...parameters) => residuals` from the equations, with `left - right` residuals; an expression without `=` counts 0 on the right.
- `options.parameters` names the symbols whose values follow the state in a call, and `options.variable` is the independent variable.
- The callable carries `states` (what each state entry stands for) and `parameters`.
- Throws a RangeError for a derivative above the first, a symbol without a value, or a state of the wrong size in a call.

## Examples

### Basic Examples

```ts
const cb = daeFunction(['x1 - sin(x2) = 0', "x2' = u"], ['x1', 'x2'], {
  variable: 't',
  parameters: ['u'],
});
cb(0.5, [0.5, 0.2], [1.5, 1], [1]); // => [0.3013306692049388, 0]
```

## See Also

[`odeFunction`](../n-o/odeFunction.md), [`daeIncidenceMatrix`](daeIncidenceMatrix.md), [`massMatrixForm`](../m/massMatrixForm.md).
