# lsqBounded

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimizers/nnls.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimizers/nnls.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
lsqBounded(AInput: NativeMatrixInput<number[][]>, bInput: ScientificVector, lowerInput: ScientificVector, upperInput: ScientificVector, opts?: LsqBoundedOptions): LsqBoundedResult
```

**See Also:** [`nnls`](../n/nnls.md)
<!-- END GENERATED -->

Box-constrained linear least squares by projected gradient.

## Details

- `lsqBounded(A, b, lb, ub, opts?)` minimizes `||A x - b||_2` over the box `lb <= x <= ub` with a projected-gradient (NNLS-style) active-set loop; `opts.tol` (default `1e-10`) and `opts.maxIter` (default `max(200, 20 n)`) bound it.
- The result `{ x, residual }` carries the solution and the residual norm at it.
- `nnls` in the same module is the special case `lb = 0, ub = Infinity`.

## Examples

### Basic Examples

A one-variable problem pinned to its upper bound:

```ts
lsqBounded([[1], [2], [1]], [3, 5, 4], [2], [1]); // => { x: [1], residual: 4.69041575982343 }
```

## See Also

[`lsqLinear`](lsqLinear.md) is the trust-region variant with the same constraints, and [`nnls`](../n/nnls.md) drops the upper bounds.
