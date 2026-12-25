# bvp4c

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/bvp-collocation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/bvp-collocation.ts)

**Surfaces:** functions export

**Usage**

```ts
bvp4c(odefun: (x: number, y: number[], p: number[]) => number[] | number, bcfun: (ya: number[], yb: number[], p: number[]) => number[] | number, solinit: BvpInitGuess, options: BvpOptions = {}): BvpSolution
```

**See Also:** [`bvalfit`](bvalfit.md) · [`bvp5c`](bvp5c.md) · [`bvpinit`](bvpinit.md) · [`bvpxtend`](bvpxtend.md)
<!-- END GENERATED -->

Fourth-order collocation solver for two-point boundary value problems (MATLAB `bvp4c`).

## Details

- `bvp4c(odefun, bcfun, solinit)` solves `y' = odefun(x, y, p)` with `bcfun(ya, yb, p) = 0` by 3-stage Lobatto IIIa (Simpson) collocation with damped Newton iteration, the Kierzenka & Shampine 2001 method (SciPy `solve_bvp`).
- Unknown parameters: `bcfun` must return `n + k` residuals when the guess holds `n` state components and the guess's `parameters` hold `k` unknowns; the solution carries them in `parameters`.
- The result `BvpSolution` holds the refined mesh `x`, the states `y`, derivatives `yp`, `parameters`, residuals `rmsResiduals`/`maxResidual`, iteration count `niter`, `status`, `message`, `success`, the solver tag and a C^1 cubic-Hermite dense interpolant `sol` (`sol.eval(x)`).
- `options.relTol` (default `1e-3`, or `tol`), `options.absTol` (default `1e-6`), `options.maxNodes` (default `1000`), `options.maxMeshIter` (default `25`), and the analytic `options.fJac`/`options.bcJac` tune the run; the mesh refines where the 5-point Gauss-Lobatto residual exceeds the tolerance.

## Examples

### Basic Examples

`y'' = -y` with `y(0) = 0` and `y'(2) = 1`, whose solution interpolates `y(x) = sin(x) / cos(2)`:

```ts
const sol = bvp4c(
  (x, y) => [y[1], -y[0]],
  (ya, yb) => [ya[0], yb[1] - 1],
  bvpinit([0, 0.5, 1, 1.5, 2], [0, 1]),
  { relTol: 1e-6 }
);
sol.success; // => true
sol.sol.eval(1); // => [-2.022053378422972, -1.2983456896953156]
```

### Possible Issues

A residual `bcfun` returns `n + k` values, not the `n` of the state alone:

```ts
(() => {
  try {
    bvp4c(
      (x, y) => [y[1], -y[0]],
      (ya, yb) => [ya[0]],
      bvpinit([0, 0.5, 1, 1.5, 2], [0, 1])
    );
  } catch (e) {
    return e.message;
  }
})().replace('bvp4c: ', ''); // => 'bcfun returned length 1, expected 2'
```

## See Also

[`bvp5c`](bvp5c.md) is the fifth-order sibling with the same interface, [`bvpinit`](bvpinit.md) builds the guess, and [`bvalfit`](bvalfit.md) is the Mathcad shooting form.
