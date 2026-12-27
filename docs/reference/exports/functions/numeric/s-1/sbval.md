# sbval

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode/mathcad-ode.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode/mathcad-ode.ts)

**Surfaces:** functions export

**Usage**

```ts
sbval(vInput: ScientificVector, x1: number, x2: number, D: (x: number, y: number[]) => number[], load: (x1: number, v: number[]) => number[], score: (x2: number, y: number[]) => number[], options: SbvalOptions = {}): number[]
```

**See Also:** [`Stiffb`](Stiffb.md) · [`Stiffr`](Stiffr.md) · [`statespace`](../s-3/statespace.md)
<!-- END GENERATED -->

Mathcad two-point BVP shooting solver (`sbval`).

## Details

- `sbval(v, x1, x2, D, load, score, options?)` shoots the ODE `dy/dx = D(x, y)` from the initial state `load(x1, v)` built from the unknowns `v`, integrates to `x2`, and drives the boundary residual `score(x2, y(x2))` to zero by damped Newton with Armijo backtracking.
- The result is the converged initial-parameter vector of length `k`; the endpoints must differ.

## Examples

### Basic Examples

Recover a zero initial value that decays to zero:

```ts
sbval(
  [1],
  0,
  1,
  (x, y) => [y[0]],
  (x, v) => [v[0]],
  (x, yEnd) => [yEnd[0]]
); // => [-9.683127748674931e-17]
```

## See Also

[`bvalfit`](../b-2/bvalfit.md) matches at an interior point instead, and [`bvp4c`](../b-2/bvp4c.md) collocates over the whole interval.
