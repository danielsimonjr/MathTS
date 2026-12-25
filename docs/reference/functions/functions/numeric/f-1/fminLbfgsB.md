# fminLbfgsB

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/unconstrained.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/unconstrained.ts)

**Surfaces:** functions export

**Usage**

```ts
fminLbfgsB(f: (x: number[]) => number, x0: readonly number[], opts: FminLbfgsBOptions = {}): OptimizeResult
```

**See Also:** [`fminCg`](fminCg.md) · [`fminNcg`](fminNcg.md) · [`fminPowell`](fminPowell.md) · [`fminTnc`](fminTnc.md) · [`fminunc`](../f-2/fminunc.md)
<!-- END GENERATED -->

Limited-memory BFGS with box constraints (SciPy `fmin_l_bfgs_b`).

## Details

- `fminLbfgsB(f, x0, opts?)` minimizes under the box `opts.bounds` (`[lo, hi][]` or `{ lb, ub }`) with the L-BFGS-B method: active-set Cauchy identification of the bound constraints, a two-loop limited-memory L-BFGS direction on the free variables, and a projected Wolfe line search.
- `opts.m` (default `10`) caps the correction-pair memory, `opts.ftol` (default `2.22e-9`) and `opts.pgtol` (default `1e-5`) the tolerances, and `opts.maxfun` (default `15000`) the evaluation budget; the analytic gradient rides on `opts.grad`.
- The result carries `hessInv`, an implicit-inverse-Hessian matvec product `LbfgsInvHessProduct`.

## Examples

### Basic Examples

A quadratic clipped to a box:

```ts
const r = fminLbfgsB((x) => (x[0] - 2) ** 2 + (x[1] + 1) ** 2, [-5, -5], {
  bounds: [
    [-10, 2],
    [-2, 5],
  ],
});
r.x; // => [2, -1.0000000000589506]
r.success; // => true
```

## See Also

[`fminTnc`](fminTnc.md) is the truncated-Newton alternative with the same boxes, and [`bfgs`](../b-1/bfgs.md) stores the full Hessian.
