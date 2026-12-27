# lsqLinear

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/least-squares.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/least-squares.ts)

**Surfaces:** functions export

**Usage**

```ts
lsqLinear(AInput: DenseOrSparseMatrix, bInput: readonly number[], opts: LsqLinearOptions = {}): OptimizeResult
```

**See Also:** [`curveFit`](../c-2/curveFit.md) · [`leastSquaresNonlinear`](leastSquaresNonlinear.md) · [`lsqcurvefit`](lsqcurvefit.md) · [`lsqlin`](lsqlin.md) · [`lsqnonlin`](../l-2/lsqnonlin.md) · [`minerr`](../m/minerr.md)
<!-- END GENERATED -->

Bounded linear least squares by trust-region reflective or BVLS (SciPy `lsq_linear`).

## Details

- `lsqLinear(A, b, opts?)` minimizes `0.5 ||A x - b||_2^2` under the box `opts.bounds` with `'trf'` (default) or `'bvls'` (Stark-Parker active set); `opts.tol` and `opts.maxIter` tune the run.
- `A` may be dense or a `SparseMatrix`; the result carries `x`, `cost`, `residuals`, `optimality`, `activeMask` and the unbounded solution `unboundedSol`.
- An active bound freezes its variable; `activeMask` marks which side each active bound sits on.

## Examples

### Basic Examples

Unconstrained, the diagonal system solves exactly:

```ts
lsqLinear(
  [
    [2, 0],
    [0, 3],
  ],
  [4, 9],
  {}
).x; // => [2, 3]
```

Bounds both at `5` clip the solution:

```ts
lsqLinear(
  [
    [2, 0],
    [0, 3],
  ],
  [4, 9],
  {
    bounds: [
      [5, null],
      [5, null],
    ],
  }
).x; // => [5, 5]
```

## See Also

[`lsqBounded`](lsqBounded.md) runs the cheaper projected-gradient loop, and [`lsqlin`](lsqlin.md) adds general linear constraints.
