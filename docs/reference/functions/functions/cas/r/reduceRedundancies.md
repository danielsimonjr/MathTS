# reduceRedundancies

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/dae-systems/redundancies.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/dae-systems/redundancies.ts)

**Surfaces:** functions export

**Usage**

```ts
reduceRedundancies(equations: string | readonly string[], variables: string | readonly string[], options: DaeOptions = {}): ReducedRedundancies
```

<!-- END GENERATED -->

Drop redundant equations and variables.

## Details

- `reduceRedundancies(equations, variables)` removes the redundant equations and the variables that they solve, and returns `{ equations, variables, solvedEquations, constantVariables, replacedVariables, otherEquations }`.
- Contradictions throw with the value that the equations require.

## Examples

### Basic Examples

```ts
reduceRedundancies(['x - x = 0'], ['x']).equations; // => []
```

### Possible Issues

Contradictory equations throw: `reduceRedundancies(['x = 1', 'x = 2'], ['x'])` raises "the equations contradict each other".

### See Also

`[reduceDifferentialOrder](reduceDifferentialOrder.md)`, `[Solve](../s-1/Solve.md)`, `EquationsToMatrix`
