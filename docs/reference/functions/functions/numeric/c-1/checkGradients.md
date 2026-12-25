# checkGradients

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/line-search.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/line-search.ts)

**Surfaces:** functions export

**Usage**

```ts
checkGradients(f: (x: number[]) => number | number[], grad: (x: number[]) => number[] | number[][], x0: readonly number[], opts: CheckGradientsOptions = {}): CheckGradientsResult
```

**See Also:** [`bracket`](../b-1/bracket.md) · [`checkGrad`](checkGrad.md) · [`lineSearch`](../l-1/lineSearch.md)
<!-- END GENERATED -->

Structured analytic-versus-finite-difference gradient comparison (MATLAB `checkGradients`).

## Details

- `checkGradients(f, grad, x0)` compares the analytic gradient against a finite-difference scheme — `opts.finiteDifferenceType` `'central'` or `'forward'` (default `'central'` for scalar objectives), step `opts.stepSize` — and reports `{ valid, maxRelDiff, maxAbsDiff, analyticGrad, finiteDiffGrad, relativeErrors }`.
- `valid` is true when every relative error stays under `opts.tolerance`; a vector-valued `f` with a Jacobian `grad` compares matrices entrywise.

## Examples

### Basic Examples

A consistent gradient passes:

```ts
const c = checkGradients(
  (x) => x[0] * x[0] + x[1] * x[1],
  (x) => [2 * x[0], 2 * x[1]],
  [1, 3]
);
c.valid; // => true
```

An inconsistent one fails with the difference reported:

```ts
const c = checkGradients(
  (x) => x[0] * x[0] + 2 * x[1],
  (x) => [2 * x[0], 2 * x[1]],
  [1, 3]
);
c.valid; // => false
```

## See Also

[`checkGrad`](checkGrad.md) reduces the same comparison to one norm, and `fmincon` accepts the analytic gradients it validates.
