# direct

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/global-search/dividing-rectangles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/global-search/dividing-rectangles.ts)

**Surfaces:** functions export

**Usage**

```ts
direct(f: (x: number[]) => number, bounds: SearchBounds, opts: DirectOptions = {}): OptimizeResult
```

<!-- END GENERATED -->

Deterministic global minimization by dividing rectangles (DIRECT).

## Details

- `direct(f, bounds)` partitions the finite search box into hyperrectangles, repeatedly splitting the potentially optimal ones, with no start point and no random numbers, and returns the best point found in an `OptimizeResult`.
- `success` means a tolerance — `opts.fMin` against the known minimum at `opts.fMinRtol`, or box volume/length `volTol`/`lenTol` — stopped the search, not a budget; `opts.eps` (default `1e-4`), `opts.maxfun` (default `1000 n`) and `opts.maxiter` (default `1000`) are the budgets.
- `opts.locallyBiased` (default `true`) runs the locally biased variant, `opts.callback` observes every trial, and every lower bound must sit below its upper bound.

## Examples

### Basic Examples

```ts
direct(
  (x) => (x[0] - 1) ** 2 + (x[1] + 0.5) ** 2,
  [
    [-4, 4],
    [-4, 4],
  ]
).x; // => [0.9999981183235773, -0.4999990591617882]
```

### Properties and Relations

The 1-D search lands at the bottom of the parabola to its tolerance:

```ts
direct((x) => (x[0] - 1.5) * (x[0] - 1.5) + 1, [[-5, 5]]).x; // => [1.4999407271926701]
```

## See Also

[`basinhopping`](../b-1/basinhopping.md) is the stochastic counterpart, and [`shgo`](../s-1/shgo.md) runs simplicial homotopies over the same boxes.
