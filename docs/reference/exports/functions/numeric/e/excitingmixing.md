# excitingmixing

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/nonlinear-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/nonlinear-systems.ts)

**Surfaces:** functions export

**Usage**

```ts
excitingmixing(F: (x: number[]) => number[], xin: readonly number[], opts?: ExcitingMixingOptions & { fullOutput?: false }): number[]
excitingmixing(F: (x: number[]) => number[], xin: readonly number[], opts: ExcitingMixingOptions & { fullOutput: true }): OptimizeResult
excitingmixing(F: (x: number[]) => number[], xin: readonly number[], opts: ExcitingMixingOptions = {}): number[] | OptimizeResult
```

**See Also:** [`anderson`](../a/anderson.md) · [`broyden1`](../b-1/broyden1.md) · [`broyden2`](../b-1/broyden2.md) · [`diagbroyden`](../d/diagbroyden.md) · [`linearmixing`](../l-1/linearmixing.md) · [`newtonKrylov`](../n/newtonKrylov.md) · [`rootResult`](../r-1/rootResult.md)
<!-- END GENERATED -->

Root of a nonlinear system by tuned diagonal exciting mixing.

## Details

- `excitingmixing(F, xin)` solves `F(x) = 0` with a diagonal Jacobian whose update takes the full residual step in coordinates that still improve and caps the per-coordinate mixing at `opts.alphamax` (default `1.0`), matching `scipy.optimize.excitingmixing`.
- The shared options match [`broyden1`](../b-1/broyden1.md): `fTol`/`tol` (default `6e-6`), `maxIter`, `alpha`, `lineSearch` and `fullOutput`.
- The aggressive per-coordinate excitation suits coordinates that converge at different speeds.

## Examples

### Basic Examples

```ts
excitingmixing((x) => [2 * x[0] - 4, 3 * x[1] - 6], [0, 0], { fTol: 1e-12 }); // => [2, 2]
```

## See Also

[`diagbroyden`](../d/diagbroyden.md) is the conservative diagonal sibling, [`linearmixing`](../l-1/linearmixing.md) uses one constant step, and [`anderson`](../a/anderson.md) accelerates with least-squares mixing.
