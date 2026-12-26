# newtonKrylov

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/nonlinear-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/nonlinear-systems.ts)

**Surfaces:** functions export

**Usage**

```ts
newtonKrylov(F: (x: number[]) => number[], xin: readonly number[], opts?: NewtonKrylovOptions & { fullOutput?: false }): number[]
newtonKrylov(F: (x: number[]) => number[], xin: readonly number[], opts: NewtonKrylovOptions & { fullOutput: true }): OptimizeResult
newtonKrylov(F: (x: number[]) => number[], xin: readonly number[], opts: NewtonKrylovOptions = {}): number[] | OptimizeResult
```

**See Also:** [`anderson`](../a/anderson.md) · [`broyden1`](../b-1/broyden1.md) · [`broyden2`](../b-1/broyden2.md) · [`diagbroyden`](../d/diagbroyden.md) · [`excitingmixing`](../e/excitingmixing.md) · [`linearmixing`](../l-1/linearmixing.md) · [`rootResult`](../r-1/rootResult.md)
<!-- END GENERATED -->

Jacobian-free Newton-Krylov root of a nonlinear system (SciPy `newton_krylov`).

## Details

- `newtonKrylov(F, xin, opts?)` solves `F(x) = 0` with Newton steps whose linear systems a restarted GMRES inner solver handles, using only directional finite differences `J v ~ (F(x + eps v) - F(x)) / eps` — no Jacobian matrix is ever stored.
- `opts.rdiff` sets the directional step, `opts.innerMaxiter`/`opts.innerTol` the inner solve, and the shared `fTol`/`maxIter`/`lineSearch`/`fullOutput` match the nonlinear family.
- Large-scale systems are the target; the memory stays at a few vectors.

## Examples

### Basic Examples

A bilinear system's double root:

```ts
newtonKrylov((x) => [x[0] + x[1] - 3, x[0] + 2 * x[1] - 5], [1, 1], { fTol: 1e-12 }); // => [1, 2]
```

## See Also

[`broyden1`](../b-1/broyden1.md) stores rank-1 approximations instead, and [`fsolve`](../f-2/fsolve.md) forms the full Jacobian.
