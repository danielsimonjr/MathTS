# nnls

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimizers/nnls.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimizers/nnls.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
nnls(AInput: NativeMatrixInput<number[][]>, bInput: ScientificVector, opts?: NnlsOptions): NnlsResult
```

**See Also:** [`lsqBounded`](../l-1/lsqBounded.md)
<!-- END GENERATED -->

Lawson-Hanson non-negative least squares.

## Details

- `nnls(A, b, opts?)` minimizes `||A x - b||_2` with the constraint `x >= 0` exactly, by the active-set algorithm of Lawson and Hanson; negative coordinates pin to zero.
- The result `{ x, residual }` carries the solution and the residual norm; `opts.tol` (default `1e-10`) and `opts.maxIter` bound the loop.
- [`lsqBounded`](../l-1/lsqBounded.md) is the generalization to both-side boxes.

## Examples

### Basic Examples

A right-hand side forcing one coordinate negative pins it to zero:

```ts
nnls(
  [
    [1, 0],
    [0, 1],
  ],
  [-1, 2]
); // => { x: [0, 2], residual: 1 }
```

## See Also

[`lsqBounded`](../l-1/lsqBounded.md) adds upper bounds, and [`lsqLinear`](../l-1/lsqLinear.md)/[`lsqlin`](../l-1/lsqlin.md) the full constraint sets.
