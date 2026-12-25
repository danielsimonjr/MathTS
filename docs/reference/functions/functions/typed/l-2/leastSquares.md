# leastSquares

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/optimization.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/optimization.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
leastSquares(AInput: NativeMatrixInput<number[][]>, rhs: number[]): number[]
leastSquares(AInput: NativeMatrixInput<number[][]>, rhs: VectorMatrix): OutputMatrix
leastSquares(AInput: NativeMatrixInput<number[][]>, rhs: ScientificVector): number[] | OutputMatrix
leastSquares(AInput: NativeMatrixInput<number[][]> | NumericOrUnitMatrix, rhs: readonly NumericOrUnit[]): NumericOrUnit[]
```

**See Also:** [`globalMinimize`](../g/globalMinimize.md) · [`maximize`](../m-1/maximize.md) · [`minimize`](../m-1/minimize.md) · [`parallelGlobalMinimize`](../p-1/parallelGlobalMinimize.md)
<!-- END GENERATED -->

Least-squares solution of an over-determined system by column-equilibrated normal equations.

## Details

- `A`, `b` — System and observations (Units supported).
- The unit of `x_j` is the unit of `b` over the unit of column `j`.

## Examples

### Basic Examples

```ts
leastSquares(
  [
    [2, 0],
    [0, 2],
  ],
  [4, 8]
); // => [2, 4]
```

## See Also

[[`pinv`](../p-1/pinv.md)](../p-1/pinv.md) gives the pseudo-inverse view.
