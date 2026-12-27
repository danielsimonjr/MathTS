# ode89

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/high-order-rk.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/high-order-rk.ts)

**Surfaces:** functions export

**Usage**

```ts
ode89(fun: OdeRhs, tSpan: readonly number[], y0: number | readonly number[], options: Omit<SolveIvpOptions, 'method'> = {}): SolveIvpResult
```

**See Also:** [`Bulstoer`](../b-1/Bulstoer.md) · [`ode78`](ode78.md) · [`rkfixed`](../r-1/rkfixed.md)
<!-- END GENERATED -->

Explicit 8th-order Runge-Kutta pair (Mathcad `ode89`).

## Details

- `ode89(fun, tSpan, y0, options?)` integrates with the 12-stage DOP853 kernel and Richardson extrapolation, giving the 8(9) explicit pair — ideal at tight tolerances for non-stiff systems.
- The result is the common `SolveIvpResult` with the shared option set; `options.denseOutput` attaches the continuous extension.

## Examples

### Basic Examples

```ts
ode89((t, y) => y, [0, 1], [1]).y.at(-1)[0]; // => 2.718281828456557
```

## See Also

[`ode78`](ode78.md) trades an order for speed, and [`dop853`](../d/dop853.md) exposes the kernel in the SciPy style.
