# lsoda

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/lsoda.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/lsoda.ts)

**Surfaces:** functions export

**Usage**

```ts
lsoda(fun: OdeRhs, tSpan: readonly number[], y0: number | readonly number[], options: Omit<SolveIvpOptions, 'method'> = {}): SolveIvpResult
```

**See Also:** [`AdamsBDF`](../a/AdamsBDF.md) · [`odeint`](../o/odeint.md)
<!-- END GENERATED -->

LSODA solver with automatic stiffness switching (SciPy `LSODA`).

## Details

- `lsoda(fun, tSpan, y0, options?)` integrates with the Adams method while the problem stays non-stiff and switches to BDF when it stiffens, monitoring the Lipschitz estimate per step.
- The result is the common `SolveIvpResult`; `options` carries the tolerances, Jacobian spec, mass matrix, events, dense output and the evaluation monitor shared by the family.
- `odeint` rides the same engine with SciPy's argument order.

## Examples

### Basic Examples

The exponential to unit time:

```ts
lsoda((t, y) => y, [0, 1], [1]).y.at(-1)[0]; // => 2.718127296523218
```

## See Also

[`AdamsBDF`](../a/AdamsBDF.md) exposes the switcher in the Mathcad form, and [`ode113`](../o/ode113.md) is the pure Adams method this starts on.
