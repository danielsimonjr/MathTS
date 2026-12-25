# reduceDAEToODE

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/dae-systems/index-reduction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/dae-systems/index-reduction.ts)

**Surfaces:** functions export

**Usage**

```ts
reduceDAEToODE(equations: string | readonly string[], variables: string | readonly string[], options: DaeOptions = {}): DaeToOdeResult
```

**See Also:** [`daeIncidenceMatrix`](../d-1/daeIncidenceMatrix.md) · [`isLowIndexDAE`](../i-2/isLowIndexDAE.md) · [`reduceDAEIndex`](reduceDAEIndex.md)
<!-- END GENERATED -->

Convert a DAE to an ODE system.

## Details

- `reduceDAEToODE(equations, variables, options?)` removes the algebraic constraints by differentiating and returns `{ equations, constraints, index }`: the ODE right sides, the constraints that were eliminated, and the index of the reduction.

## Examples

### Basic Examples

```ts
reduceDAEToODE(["x' = y'", '0 = x'], ['x(t)', 'y(t)']).index; // => 1
```

### See Also

`[reduceDAEIndex](reduceDAEIndex.md)`, `[odeToVectorField](../n-o/odeToVectorField.md)`, `[reduceDifferentialOrder](reduceDifferentialOrder.md)`
