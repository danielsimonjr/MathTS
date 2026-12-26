# solveBlock

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/solve-block/solve-block.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/solve-block/solve-block.ts)

**Surfaces:** functions export

**Usage**

```ts
solveBlock(definition: SolveBlockDefinition): SolveBlock
```

<!-- END GENERATED -->

A Mathcad solve block.

## Details

- `solveBlock(definition)` builds the block from the guesses, the constraints, and the option keys (`unknowns`, `equalities`, `inequalities`, `parameters`, `constants`, `method`, `tol`, `ctol`, `maxIter`, `multiStart`, `jacobian`); the block holds no state between calls.
- `block.find(params)` solves the equations, `block.minerr` the least-squares compromise, `block.minimize`/`maximize` a constrained objective, `block.findSymbolic` the symbolic form, and `block.odesolve` the ODE of a text; `toFunction(kind)` fixes the unknowns as parameters.
- Units convert: every unknown keeps the unit of its guess, both sides of a constraint share one dimension, and a plain `0` is the zero of any dimension.

## Examples

### Basic Examples

```ts
solveBlock({
  guesses: { x: 1, y: 1 },
  constraints: ['x^2 + y^2 = r^2', 'y = 2 * x', 'x > 0'],
  parameters: ['r'],
}).find({ r: 5 }).values.x; // => 2.2360679775069987
```

## See Also

[`FindInstance`](../f-1/FindInstance.md), [`solve`](solve-2.md), [`NSolveValues`](../n-o/NSolveValues.md)
