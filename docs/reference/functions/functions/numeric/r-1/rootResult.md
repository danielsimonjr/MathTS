# rootResult

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/nonlinear-systems.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/nonlinear-systems.ts)

**Surfaces:** functions export

**Usage**

```ts
rootResult(F: ((x: number[]) => number | number[]) | ((x: number) => number), x0: number | readonly number[], opts: RootSystemOptions = {}): OptimizeResult
```

**See Also:** [`anderson`](../a/anderson.md) · [`broyden1`](../b-1/broyden1.md) · [`broyden2`](../b-1/broyden2.md) · [`diagbroyden`](../d/diagbroyden.md) · [`excitingmixing`](../e/excitingmixing.md) · [`linearmixing`](../l-1/linearmixing.md) · [`newtonKrylov`](../n/newtonKrylov.md)
<!-- END GENERATED -->

Method-selecting nonlinear system root finder (SciPy `root`).

## Details

- `rootResult(F, x0, opts)` solves the vector residual system with one of the SciPy methods — `'hybr'`, `'lm'`, `'dogleg'`, the quasi-Newton set, or `'df-sane'` — and always returns a standardized `OptimizeResult`; a 1-D system may take a scalar start.
- `opts.method` picks the solver (a Jacobian `opts.jac` where supported), the tolerances and budget complete the options.

## Examples

### Basic Examples

The default method on a bilinear system:

```ts
rootResult((x) => [x[0] + x[1] - 3, x[0] + 2 * x[1] - 5], [1, 1]).x; // => [0.9999999999633293, 2.0000000000263123]
```

## See Also

[`fsolve`](../f-2/fsolve.md) is the Mathcad dispatcher, [`rootScalar`](rootScalar.md) the scalar form, and the quasi-Newton solvers [`broyden1`](../b-1/broyden1.md)/[`anderson`](../a/anderson.md) run bare.
