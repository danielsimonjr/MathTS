# reduceDifferentialOrder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/dae-systems/order-reduction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/dae-systems/order-reduction.ts)

**Surfaces:** functions export

**Usage**

```ts
reduceDifferentialOrder(equations: string | readonly string[], variables: string | readonly string[], options: DaeOptions = {}): ReducedOrderSystem
```

**See Also:** [`odeToVectorField`](../n-o/odeToVectorField.md)
<!-- END GENERATED -->

Higher-order equations as a first-order system.

## Details

- `reduceDifferentialOrder(equations, variables, options?)` gives every function of order `n > 1` the new functions `Dyt(t)`, `Dytt(t)`, ... and returns `{ equations, variables, relations }` with what the new functions stand for; algebraic equations stay as they are.
- Throws a RangeError when no equation has a derivative of a listed function above the variable.

## Examples

### Basic Examples

```ts
reduceDifferentialOrder(["y'' + y'*sin(y) = t"], ['y(t)']).relations[0].variable; // => 'Dyt(t)'
```

### See Also

`[odeToVectorField](../n-o/odeToVectorField.md)`, `[reduceDAEToODE](reduceDAEToODE.md)`, `[daeFunction](../d-1/daeFunction.md)`
