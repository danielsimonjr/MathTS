# ode78

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/high-order-rk.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/high-order-rk.ts)

**Surfaces:** functions export

**Usage**

```ts
ode78(fun: OdeRhs, tSpan: readonly number[], y0: number | readonly number[], options: Omit<SolveIvpOptions, 'method'> = {}): SolveIvpResult
```

**See Also:** [`Bulstoer`](../b-1/Bulstoer.md) · [`ode89`](ode89.md) · [`rkfixed`](../r-1/rkfixed.md)
<!-- END GENERATED -->

Explicit 7th-order Runge-Kutta pair (DOPRI 7/8, MATLAB `ode78`).

## Details

- `ode78(fun, tSpan, y0, options?)` integrates with the Dormand-Prince 7(8) explicit pair — a high-accuracy non-stiff workhorse with error control on the embedded pair.
- The result is the common `SolveIvpResult`; `options` carries the tolerances, step limits, events, dense-output and monitor options of the IVP family.

## Examples

### Basic Examples

The exponential, integrated to unit time:

```ts
ode78((t, y) => y, [0, 1], [1]).y.at(-1)[0]; // => 2.7182817759282294
```

## See Also

[`ode89`](ode89.md) pushes the order to 8(9), and [`dop853`](../d/dop853.md) is the SciPy-named kernel behind the pair.
