# fminCg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/unconstrained.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/unconstrained.ts)

**Surfaces:** functions export

**Usage**

```ts
fminCg(f: (x: number[]) => number, x0: readonly number[], opts: FminCgOptions = {}): OptimizeResult
```

**See Also:** [`fminLbfgsB`](fminLbfgsB.md) · [`fminNcg`](fminNcg.md) · [`fminPowell`](fminPowell.md) · [`fminTnc`](fminTnc.md) · [`fminunc`](../f-2/fminunc.md)
<!-- END GENERATED -->

Nonlinear conjugate-gradient minimization (SciPy `fmin_cg`).

## Details

- `fminCg(f, x0, opts?)` minimizes the smooth objective with Polak-Ribiere+ conjugate-gradient steps and a strong-Wolfe line search (`opts.c1` default `1e-4`, `opts.c2` default `0.4`), returning an `OptimizeResult`.
- `opts.grad` (alias `jac`) supplies the analytic gradient; the default is a finite-difference gradient. `gtol`/`tol` (gradient tolerance) and `maxiter` bound the run.
- One gradient evaluation per iteration keeps memory at two vectors, which suits large unconstrained problems.

## Examples

### Basic Examples

```ts
const r = fminCg((x) => (x[0] - 2) ** 2 + (x[1] + 1) ** 2, [0, 0]);
r.x; // => [2.0000000000073337, -0.9999999999853326]
r.success; // => true
```

## See Also

[`fminNcg`](fminNcg.md) adds Newton corrections, [`bfgs`](../b-1/bfgs.md) stores the Hessian approximation, and [`fminLbfgsB`](fminLbfgsB.md) caps memory on box constraints.
