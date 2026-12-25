# solvePDE

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/numeric/other.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/numeric/other.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
solvePDE(pde: { alpha: f64 }, domain: { L: f64; nx: i32; nt: i32; T: f64 }, bc: { left: f64; right: f64; initial: (x: f64) => f64 }, options?: { allowUnstable?: boolean }): { x: number[]; u: number[] }
solvePDE(pde: { alpha: NumericOrUnit }, domain: { L: NumericOrUnit; nx: i32; nt: i32; T: NumericOrUnit }, bc: { left: NumericOrUnit; right: NumericOrUnit; initial: | ((x: f64) => NumericOrUnit) | ((x: UnitInstance) => NumericOrUnit) | ((x: Numer...
solvePDE(pde: { alpha: NumericOrUnit }, domain: { L: NumericOrUnit; nx: i32; nt: i32; T: NumericOrUnit }, bc: { left: NumericOrUnit; right: NumericOrUnit; initial: (x: never) => unknown; }, options?: { allowUnstable?: boolean }): { x: number[]; ...
```

**See Also:** [`chebyshevApprox`](../c-2/chebyshevApprox.md) · [`linprog`](../l-3/linprog.md) · [`nullspace`](../n-2/nullspace.md) · [`padeApproximant`](../p-1/padeApproximant.md) · [`quadprog`](../q/quadprog.md) · [`rank`](../r-1/rank.md) · [`residue`](../r-1/residue.md)
<!-- END GENERATED -->

Solve the 1-D heat equation with an explicit scheme on a fixed grid.

## Details

- `pde` — `{ alpha }` diffusivity.
- `domain` — `{ L, nx, nt, T }` geometry and time steps.
- `bc` — `{ left, right, initial }` boundary data.
- `options` — `{ allowUnstable }` guards the CFL condition.
- Returns `{ x, u }`.

## Examples

### Basic Examples

```ts
const s = solvePDE(
  { alpha: 1 },
  { L: 1, nx: 3, nt: 2, T: 0.1 },
  { left: 0, right: 0, initial: (x) => 1 }
);
s.x.length; // => 3
```

## See Also

[`odeAdaptiveStep`](../o/odeAdaptiveStep.md) for ODEs.
