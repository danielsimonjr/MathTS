# shgo

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/global-search/simplicial-homology.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/global-search/simplicial-homology.ts)

**Surfaces:** functions export

**Usage**

```ts
shgo(f: (x: number[]) => number, bounds: SearchBounds, opts: ShgoOptions = {}): ShgoResult
```

<!-- END GENERATED -->

Simplicial homotopy global optimization (SciPy `shgo`).

## Details

- `shgo(f, bounds, opts?)` maps the low-error local minima of the objective over the box by simplicial homotopy, returning `{ x, fun, xl, funl, minimizerPool, ... }` — the best point, the distinct minima list and the pool; every bound must hold `lo < hi`.
- The homotopy iterations and simplex sampling ride on `opts` (`n`, `iters`, sampling method and the local solver); `success` marks a tolerance stop, not a budget.

## Examples

### Basic Examples

A displaced parabola:

```ts
shgo((x) => (x[0] - 1) ** 2, [[0, 2]]).x; // => [1.0000000000000524]
```

## See Also

[`direct`](../d/direct.md) partitions the box without homotopies, and [`simulannealbnd`](simulannealbnd.md) anneals instead.
