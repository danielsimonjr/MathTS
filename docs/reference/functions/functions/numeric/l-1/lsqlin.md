# lsqlin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/least-squares.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/least-squares.ts)

**Surfaces:** functions export

**Usage**

```ts
lsqlin(CInput: DenseOrSparseMatrix, dInput: readonly number[], opts: LsqlinOptions = {}): LsqlinResult
```

**See Also:** [`curveFit`](../c-2/curveFit.md) · [`leastSquaresNonlinear`](leastSquaresNonlinear.md) · [`lsqLinear`](lsqLinear.md) · [`lsqcurvefit`](lsqcurvefit.md) · [`lsqnonlin`](../l-2/lsqnonlin.md) · [`minerr`](../m/minerr.md)
<!-- END GENERATED -->

Linear least squares with linear constraints (MATLAB `lsqlin`).

## Details

- `lsqlin(C, d, opts)` minimizes `||C x - d||_2^2` subject to the linear inequalities `A x <= b`, equalities `Aeq x = beq` and the box bounds declared in `opts`.
- The result carries `x`, `resnorm`, `residual`, `exitflag`, the multipliers `lambda`, the iteration count and `success`.
- The interior-point/active-set blend matches the other constraint handlers of this module.

## Examples

### Basic Examples

A plain least-squares problem with a lower bound:

```ts
lsqlin([[1], [2]], [3, 5], { lb: [0] }).x; // => [2.5999999999999996]
```

## See Also

[`lsqLinear`](lsqLinear.md) bounds only, and [`lsqnonlin`](../l-2/lsqnonlin.md) extends to nonlinear residuals.
