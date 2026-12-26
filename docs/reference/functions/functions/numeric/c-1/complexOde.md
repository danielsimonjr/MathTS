# complexOde

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/ode-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/ode-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
complexOde(fun: (t: number, z: Complex[], ...args: unknown[]) => OdeComplexInput[] | OdeComplexInput): ComplexOdeIntegrator
```

**See Also:** [`ode`](../o/ode.md)
<!-- END GENERATED -->

Complex-valued ODE integrator (SciPy `complex_ode`).

## Details

- `complexOde(fun)` wraps a complex RHS `(t, z) => Complex[]` in a stateful integrator that splits real and imaginary parts into a `2n`-dimensional real system, so any real solver — `RK45`, `DOP853`, `BDF`, `Radau`, `LSODA`, `Adams` — integrates complex ODEs.
- The SciPy-style methods chain: `setIntegrator(name, params)`, `setInitialValue(z0, t0)`, `setFParams(...args)`, `integrate(t1)` and `successful()`; `solve(tSpan, z0, options?)` runs a full trajectory and returns `{ t, y, success, nfev }`.
- State values are `Complex` instances, numbers are accepted as real-valued states, and every state entry must be finite.

## Examples

### Basic Examples

Integrate `dz/dt = i` from `z(0) = 1` to `t = 1`, which lands on `1 + i`:

```ts
const iv = complexOde((t, z) => [new Complex(0, 1)]).setInitialValue([new Complex(1, 0)]);
iv.integrate(1).map((c) => [c.re, c.im]); // => [[1, 1]]
```

### Properties and Relations

The stateful handle reports its current state:

```ts
const iv = complexOde((t, z) => [new Complex(0, 1)]).setInitialValue([new Complex(1, 0)]);
iv.t; // => 0
iv.integrate(0.5).map((c) => +c.im.toFixed(9)); // => [0.5]
```

## See Also

[`solveIvp`](../s-2/solveIvp.md) integrates real systems, and [`odeint`](../o/odeint.md) exposes the SciPy LSODA form of the same engine.
