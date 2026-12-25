# equationsToMatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/equation-solving/equation-tools.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/equation-solving/equation-tools.ts)

**Surfaces:** functions export

**Usage**

```ts
equationsToMatrix(equations: string | readonly string[], variables?: string | readonly string[]): EquationMatrix
```

**See Also:** [`findDecoupledBlocks`](../f-2/findDecoupledBlocks.md) · [`finverse`](../f-2/finverse.md) · [`isolate`](../i-2/isolate.md) · [`poles`](../p-q/poles.md) · [`symLinsolve`](../s-2/symLinsolve.md)
<!-- END GENERATED -->

A linear system as a matrix and right side.

## Details

- `equationsToMatrix(eqns, vars)` extracts the coefficient matrix `A` and the right side `b` of a linear system, and returns `{ A, b, variables }`; other symbols go into the coefficients.

## Examples

### Basic Examples

```ts
equationsToMatrix(['x + y = 1', 'x - y = 1'], ['x', 'y']); // => { A: [['1', '1'], ['1', '-1']], b: ['1', '1'], variables: ['x', 'y'] }
```

## See Also

[`CoefficientArrays`](../c-1/CoefficientArrays.md), [`symLinsolve`](../s-2/symLinsolve.md), [`Solve`](../s-1/Solve.md).
