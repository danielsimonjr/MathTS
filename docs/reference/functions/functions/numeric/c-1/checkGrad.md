# checkGrad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/line-search.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/line-search.ts)

**Surfaces:** functions export

**Usage**

```ts
checkGrad(func: (x: number[]) => number, grad: (x: number[]) => number[], x0: readonly number[], opts: CheckGradOptions = {}): number
```

**See Also:** [`checkGradients`](checkGradients.md) · [`lineSearch`](../l-1/lineSearch.md)
<!-- END GENERATED -->

Check an analytic gradient against a finite-difference approximation.

## Details

- `checkGrad(func, grad, x0)` returns the Euclidean norm `‖grad(x0) - approx_grad(x0)‖2`, where the approximation is a forward finite difference with step `opts.epsilon` (default `sqrt(Number.EPSILON)`); a near-zero result means the analytic gradient agrees.
- `opts.direction: 'all'` (default) checks every coordinate, `'random'` checks one random unit direction sized by `opts.seed`.

## Examples

### Basic Examples

A correct gradient differs by `0`:

```ts
checkGrad(
  (x) => x[0] * x[0] + x[1] * x[1],
  (x) => [2 * x[0], 2 * x[1]],
  [1, 3]
); // => 0
```

A wrong component shows up in the norm:

```ts
checkGrad(
  (x) => x[0] * x[0] + 2 * x[1],
  (x) => [2 * x[0], 3 * x[1]],
  [1, 3]
); // => 7
```

## See Also

[`checkGradients`](checkGradients.md) reports a structured per-entry comparison, and [`checkGrad`]'s consumers [`fminunc`](../f-2/fminunc.md) and [`bfgs`](../b-1/bfgs.md) both accept analytic gradients.
