# rkfixed

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/high-order-rk.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/high-order-rk.ts)

**Surfaces:** functions export

**Usage**

```ts
rkfixed(y0: number | readonly number[], t0: number, t1: number, npoints: number, D: OdeRhs): MathcadOdeResult
```

**See Also:** [`Bulstoer`](../b-1/Bulstoer.md) · [`ode78`](../o/ode78.md) · [`ode89`](../o/ode89.md)
<!-- END GENERATED -->

Fixed-step classical RK4 (Mathcad `rkfixed`).

## Details

- `rkfixed(y0, t0, t1, npoints, D)` integrates `dy/dt = D(t, y)` with fixed-step classical fourth-order Runge-Kutta over `npoints` equal intervals — no adaptivity, no error control.
- The result `{ t, y, table, sol }` matches the Mathcad solver family; `npoints` counts intervals.
- A scalar `y0` gives a flat `y`; a vector gives one row per sample.

## Examples

### Basic Examples

```ts
const r = rkfixed(1, 0, 1, 4, (t, y) => y);
r.table[2]; // => [0.5, 1.648699469036526]
```

## See Also

[`Bulstoer`](../b-1/Bulstoer.md) and [`Adams`](../a/Adams.md) adapt while keeping the same result shape, and [`gaussLegendre4`](../g-h/gaussLegendre4.md) is the implicit alternative.
