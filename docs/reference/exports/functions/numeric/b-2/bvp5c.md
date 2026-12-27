# bvp5c

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/bvp-collocation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/bvp-collocation.ts)

**Surfaces:** functions export

**Usage**

```ts
bvp5c(odefun: (x: number, y: number[], p: number[]) => number[] | number, bcfun: (ya: number[], yb: number[], p: number[]) => number[] | number, solinit: BvpInitGuess, options: BvpOptions = {}): BvpSolution
```

**See Also:** [`bvalfit`](bvalfit.md) · [`bvp4c`](bvp4c.md) · [`bvpinit`](bvpinit.md) · [`bvpxtend`](bvpxtend.md)
<!-- END GENERATED -->

Fifth-order collocation solver for two-point boundary value problems (MATLAB `bvp5c`).

## Details

- `bvp5c(odefun, bcfun, solinit)` solves the same two-point BVP as [`bvp4c`](bvp4c.md) with the 4-stage Lobatto IIIa method of Kierzenka & Shampine 2008, whose collocation solution is superconvergent of order 6 at the mesh nodes with a fifth-order continuous extension.
- The interface matches `bvp4c`: unknown parameters ride in the guess from [`bvpinit`](bvpinit.md), `bcfun` returns `n + k` residuals, and `options.relTol` (default `1e-3`), `absTol`, `maxNodes`, `maxMeshIter`, `fJac` and `bcJac` tune the adaptive refinement.
- The result carries `x`, `y`, `yp`, `parameters`, the residuals, `sol` (an exact degree-4 C^1 interpolant) and the solver tag.

## Examples

### Basic Examples

The same Dirichlet-Neumann problem `y'' = -y`, `y(0) = 0`, `y'(2) = 1`:

```ts
const sol = bvp5c(
  (x, y) => [y[1], -y[0]],
  (ya, yb) => [ya[0], yb[1] - 1],
  bvpinit([0, 0.5, 1, 1.5, 2], [0, 1])
);
sol.success; // => true
sol.solver; // => 'bvp5c'
sol.sol.eval(1); // => [-2.02205421851474, -1.2983465211019092]
```

## See Also

[`bvp4c`](bvp4c.md) is the fourth-order sibling, [`bvpinit`](bvpinit.md) builds the guess, and [`bvalfit`](bvalfit.md) is the Mathcad shooting form.
