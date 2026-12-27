# lineSearch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/optimize/line-search.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/optimize/line-search.ts)

**Surfaces:** functions export

**Usage**

```ts
lineSearch(f: (x: number[]) => number, fprime: (x: number[]) => number[], xk: readonly number[], pk: readonly number[], opts: LineSearchOptions = {}): LineSearchResult
```

**See Also:** [`checkGrad`](../c-1/checkGrad.md) · [`checkGradients`](../c-1/checkGradients.md)
<!-- END GENERATED -->

Strong-Wolfe line search along a descent direction (SciPy `line_search`).

## Details

- `lineSearch(f, fprime, xk, pk, opts?)` steps along `pk` from `xk` until the strong Wolfe conditions hold (Armijo decrease plus curvature), by Nocedal-Wright Algorithms 3.5/3.6; `opts.c1` (default `1e-4`), `opts.c2` (default `0.9`), `opts.amax` and `opts.maxiter` bound it.
- The result `{ alpha, fc, gc, fval, oldFval, grad }` reports the step and the cached evaluations.
- `pk` must be a descent direction, `grad(xk)^T pk < 0`.

## Examples

### Basic Examples

A full step to the minimum of the parabola:

```ts
const r = lineSearch(
  (x) => x[0] ** 2,
  (x) => [2 * x[0]],
  [1],
  [-1]
);
r.alpha; // => 1
r.fval; // => 0
```

## See Also

[`fminCg`](../f-1/fminCg.md) and [`fminNcg`](../f-1/fminNcg.md) run this search inside their iterations, and [`bracket`](../b-1/bracket.md) is the bracketing first pass.
