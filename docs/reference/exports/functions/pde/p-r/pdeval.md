# pdeval

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-solvers/pdepe.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-solvers/pdepe.ts)

**Surfaces:** functions export

**Usage**

```ts
pdeval(m: 0 | 1 | 2, x: readonly number[], ui: readonly number[], xout: number | readonly number[]): PDEValResult
```

**See Also:** [`pdepe`](pdepe.md)
<!-- END GENERATED -->

Interpolates a `pdepe` solution at arbitrary points (MATLAB `pdeval`).

## Details

- `pdeval(m, x, ui, xout)` reads one solution row `ui` (the number of grid points, optionally one row per coupled equation) at the positions in `xout` and returns `{ uout, duoutdx }` — linear interpolation of the grid value and its spatial derivative.
- The `m` parameter must match the `pdepe` run so cylindrical and spherical metrics stay consistent.

## Examples

### Basic Examples

```ts
const xmesh = Array.from({ length: 21 }, (_, i) => i / 20);
const r = pdepe(
  0,
  (_x, _t, _u, dudx) => [1, dudx[0], 0],
  (x) => Math.sin(x),
  (_xl, ul, _xr, ur) => [ul[0], 0, ur[0], 0],
  xmesh,
  [0, 0.05, 0.1]
);
const v = pdeval(0, xmesh, r.sol[2], 0.55);
v.uout[0].toFixed(4); // => '0.2214'
```

## See Also

[`pdepe`](pdepe.md) produces the solution row, and [`interpolateSolution`](../g-l/interpolateSolution.md) is the finite-element counterpart.
