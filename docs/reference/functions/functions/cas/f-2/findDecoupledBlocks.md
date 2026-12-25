# findDecoupledBlocks

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/equation-solving/equation-tools.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/equation-solving/equation-tools.ts)

**Surfaces:** functions export

**Usage**

```ts
findDecoupledBlocks(equations: readonly string[], variables: readonly string[]): DecoupledBlocks
```

**See Also:** [`equationsToMatrix`](../e/equationsToMatrix.md) · [`finverse`](finverse.md) · [`isolate`](../i-2/isolate.md) · [`poles`](../p-q/poles.md) · [`symLinsolve`](../s-2/symLinsolve.md)
<!-- END GENERATED -->

The solvable blocks of a system.

## Details

- `findDecoupledBlocks(equations, vars)` finds the blocks of variables that the equations solve one after another: `{ equationBlocks, variableBlocks }`, one index list per block.
- The system needs as many equations as variables, and the equations must determine the variables.

## Examples

### Basic Examples

```ts
findDecoupledBlocks(['x1', 'x2'], ['x1', 'x2']); // => { equationBlocks: [[0], [1]], variableBlocks: [[0], [1]] }
```

## See Also

[`equationsToMatrix`](../e/equationsToMatrix.md), [`symLinsolve`](../s-2/symLinsolve.md), [`Solve`](../s-1/Solve.md).
