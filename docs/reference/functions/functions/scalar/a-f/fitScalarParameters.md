# fitScalarParameters

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/fit-scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/fit-scalar.ts)

**Surfaces:** functions export

**Usage**

```ts
fitScalarParameters(node: ScalarNode, columns: readonly Float64Array[], observed: Float64Array, variables: readonly string[], options: FitScalarOptions): FitScalarResult
```

<!-- END GENERATED -->

Fits free parameters of a scalar expression to columnar data.

## Details

- Compiles the tree with gradients and drives `Levenberg–Marquardt`, `bfgs` and `nelderMead` over the residual; loss sums use core `pairwiseSum`/`pairwiseDot` for deterministic order.
- `options.loss` accepts a loss name, a parameterized specification object, a [`ScalarLossDescriptor`](../g-n/huberLoss.md), or a custom `(pred, obs, weight) => number`; `'l2'` is the default. `rowWeights` re-weights rows, `reduction` aggregates `'sum'` (default) or `'mean'`.
- `restarts` (default 2) seeds restarts; `initial` supplies a starting vector; `algorithm` pins one optimizer; `maxIterations` (default 8) and `maxEvaluations` bound each fit.
- `invalidRows: 'reject'` scores every invalid row at `+Infinity`; `'penalize'` adds a fixed per-row penalty instead. Returns `{ node, parameters, loss, ... }` on the fitted tree.

## Examples

### Basic Examples

```ts
const node = scalar.op('*', [scalar.symbol('a'), scalar.symbol('x')]);
const x = new Float64Array([1, 2, 3]);
const y = new Float64Array([2, 4, 6]);
const { parameters } = fitScalarParameters(node, [x], y, ['x'], { parameters: ['a'], restarts: 0 });
parameters[0]; // => 2
```

### Properties & Relations

```ts
const node = scalar.op('*', [scalar.symbol('a'), scalar.symbol('x')]);
const x = new Float64Array([1, 2, 3]);
const y = new Float64Array([2, 4, 6]);
fitScalarParameters(node, [x], y, ['x'], { parameters: ['a'], restarts: 0 }).loss; // => 0
```

## See Also

[`compileScalarGradient`](compileScalarGradient.md) supplies the gradients, and [`searchScalars`](../p-s/searchScalars.md) evolves whole trees with this fitter inside the loop.
