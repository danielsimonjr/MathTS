# odeint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/ode-1634/lsoda.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/ode-1634/lsoda.ts)

**Surfaces:** functions export

**Usage**

```ts
odeint(func: (y: number[], t: number, ...args: unknown[]) => number[] | number, y0: number | readonly number[], t: readonly number[], options: OdeintOptions & { tfirst?: false; fullOutput: true }): OdeintFullResult
odeint(func: (t: number, y: number[], ...args: unknown[]) => number[] | number, y0: number | readonly number[], t: readonly number[], options: OdeintOptions & { tfirst: true; fullOutput: true }): OdeintFullResult
odeint(func: (t: number, y: number[], ...args: unknown[]) => number[] | number, y0: number | readonly number[], t: readonly number[], options: OdeintOptions & { tfirst: true; fullOutput?: false }): number[][]
odeint(func: (y: number[], t: number, ...args: unknown[]) => number[] | number, y0: number | readonly number[], t: readonly number[], options?: OdeintOptions & { tfirst?: false; fullOutput?: false }): number[][]
odeint(func: | ((y: number[], t: number, ...args: unknown[]) => number[] | number) | ((t: number, y: number[], ...args: unknown[]) => number[] | number), y0: number | readonly number[], t: readonly number[], options?: OdeintOptions): number[][...
odeint(func: | ((y: number[], t: number, ...args: unknown[]) => number[] | number) | ((t: number, y: number[], ...args: unknown[]) => number[] | number), y0: number | readonly number[], t: readonly number[], options: OdeintOptions = {}): numbe...
```

**See Also:** [`AdamsBDF`](../a/AdamsBDF.md) · [`lsoda`](../l-1/lsoda.md)
<!-- END GENERATED -->

SciPy-style `odeint` over LSODA.

## Details

- `odeint(func, y0, t, options?)` integrates with the LSODA engine and reports the states at the exact sample times `t` — a scalar start is also accepted; the integrand reads `(y, t)` (SciPy order) unless `options.tfirst: true`, and `options` carries the tolerances (default `1.49012e-8`), `Dfun`, `h0`/`hmin`/`hmax`, `mxstep` and `fullOutput`.
- Without `fullOutput` the result is the matrix of states at each `t`; with it, `{ y, info }` pairs the states with the run statistics.

## Examples

### Basic Examples

Sample the exponential integrator at two times:

```ts
odeint((y, t) => y, [1], [0, 1]); // => [[1], [2.7182817927999077]]
```

## See Also

[`lsoda`](../l-1/lsoda.md) is the underlying driver, and [`solveIvp`](../s-2/solveIvp.md) is the SciPy `solve_ivp` form.
