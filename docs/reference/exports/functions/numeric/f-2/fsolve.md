# fsolve

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/root-finding/fsolve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/root-finding/fsolve.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
fsolve(F: FsolveField, x0: number | readonly number[], opts?: FsolveOptions & { fullOutput?: false; }): number[]
fsolve(F: FsolveField, x0: UnitInstance | readonly UnitInstance[] | readonly NumericOrUnit[], opts?: FsolveOptions & { fullOutput?: false; }): NumericOrUnit[]
fsolve(F: FsolveField, x0: number | readonly number[] | VectorMatrix, opts: FsolveOptions & { fullOutput: true; }): OptimizeResult
fsolve(F: FsolveField, x0: VectorMatrix, opts?: FsolveOptions & { fullOutput?: false; }): ReturnType<typeof vectorResult>
```

**See Also:** [`root`](../r-1/root.md)
<!-- END GENERATED -->

Damped-Newton solver for nonlinear systems (MATLAB/SciPy `fsolve`).

## Details

- `fsolve(F, x0, opts?)` solves `F(x) = 0` for the vector residual map with damped Newton steps (backtracking line search) built on the central-difference Jacobian and an LU solve; a 1-D system may take a scalar start.
- The residual map may carry homogeneous or per-coordinate units end to end, in which case the solution keeps them.
- Tolerances, iteration budget and the method tag ride on `opts`; a singular Jacobian at the start throws rather than guessing.

## Examples

### Basic Examples

```ts
fsolve((x) => [x[0] + x[1] - 3, x[0] + 2 * x[1] - 5], [1, 1]); // => [0.9999999999633293, 2.0000000000263123]
```

### Possible Issues

A singular starting Jacobian stops the method:

```ts
(() => {
  try {
    fsolve((x) => [x[0] * x[1], x[0] * x[1] - 1], [0, 0]);
  } catch (e) {
    return e.message.includes('singular');
  }
})(); // => true
```

## See Also

[`broyden1`](../b-1/broyden1.md), [`anderson`](../a/anderson.md) and [`newtonKrylov`](../n/newtonKrylov.md) are the quasi-Newton alternatives, and [`rootResult`](../r-1/rootResult.md) dispatches them from one entry point.
