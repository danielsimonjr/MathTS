# bvalfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/bvp-collocation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/bvp-collocation.ts)

**Surfaces:** functions export

**Usage**

```ts
bvalfit(v1: readonly number[], v2: readonly number[], x1: number, x2: number, xf: number, D: OdeRhs, load1: (x1: number, v1: number[]) => number[], load2: (x2: number, v2: number[]) => number[], score?: (xf: number, yLeft: number[], yRight: number[]) => number[], options?: BvalfitOptions): BvalfitResult
```

**See Also:** [`bvp4c`](bvp4c.md) · [`bvp5c`](bvp5c.md) · [`bvpinit`](bvpinit.md) · [`bvpxtend`](bvpxtend.md)
<!-- END GENERATED -->

Mathcad interior-matching shooting solver for two-point boundary value problems.

## Details

- `bvalfit(v1, v2, x1, x2, xf, D, load1, load2, score?, options?)` integrates the ODE `D(x, y)` forward from `x1` to the interior point `xf` starting from `load1(x1, v1)`, backward from `x2` to `xf` starting from `load2(x2, v2)`, and Newton-solves the matching residual `score(xf, yLeft, yRight) = 0` (default `yLeft - yRight`) for the shooting parameters `[v1, v2]`.
- The result `BvalfitResult` carries the converged parameters `v1`, `v2` and `v`, the residual `residual`, its infinity norm `residualNorm`, `converged`, `iterations`, and the two IVP solutions `solLeft` and `solRight`.
- `options.tol` (default `1e-9`), `maxIter` (default `50`), `ivpRtol` (default `1e-10`), `ivpAtol` (default `1e-12`) and `method` (default `'RK45'`) tune the runs.

## Examples

### Basic Examples

`y'' = -y` with `y'(0)` unknown and `y'(1) = 2` fixed; the forward shot starts `[0, v1]`, the backward shot `[v2, 2]`:

```ts
const r = bvalfit(
  [1],
  [0.8],
  0,
  1,
  0.5,
  (x, y) => [y[1], -y[0]],
  (x, v) => [0, v[0]],
  (x, v) => [v[0], 2]
);
r.converged; // => true
r.v1; // => [3.7016314353445177]
r.v2; // => [3.1148154493151354]
```

The converged `v1` is `2 / cos(1)`, the exact amplitude of `y = 2 sin(x) / cos(1)`:

```ts
2 / Math.cos(1); // => 3.701631435361851
```

## See Also

[`bvp4c`](bvp4c.md) and [`bvp5c`](bvp5c.md) collocate instead of shooting, and [`solveIvp`(../s-2/solveIvp.md) runs the single IVPs [`bvalfit`](bvalfit.md) composes.
