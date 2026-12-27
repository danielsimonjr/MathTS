# brute

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/global-search/grid-search.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/global-search/grid-search.ts)

**Surfaces:** functions export

**Usage**

```ts
brute(f: (x: number[]) => number, ranges: readonly GridRange[], opts: BruteOptions = {}): BruteResult
```

<!-- END GENERATED -->

Exhaustive grid search with an optional local refinement.

## Details

- `brute(f, ranges)` evaluates `f` on a regular grid — one range per variable, `[lo, hi]` sampled at `Ns` points (default `20`, both ends included) or a `{ start, stop, step }` slice — and returns the lowest grid point as an `OptimizeResult` with the grid in `axes` and the flattened objective in `values`.
- `options.finish` (default `'Nelder-Mead'`, or a custom function, or `null` for none) runs a local search from the best grid point, so the reported `x` is usually grid-independent.
- The grid is capped at `1e7` points, and an empty or non-finite range throws.

## Examples

### Basic Examples

```ts
brute((x) => (x[0] - 0.3) ** 2, [[0, 1]], { Ns: 5, finish: null }).x; // => [0.25]
```

The default `finish` refines past the grid resolution:

```ts
brute((x) => (x[0] - 2) * (x[0] - 2) + 1, [[-3, 3]]).x; // => [2.000000003137086]
brute((x) => (x[0] - 2) * (x[0] - 2) + 1, [[-3, 3]]).fun; // => 1
```

### Properties and Relations

The grid itself is available for inspection:

```ts
brute((x) => (x[0] - 2) * (x[0] - 2) + 1, [[-3, 3]], { Ns: 3, finish: null }).axes; // => [[-3, 0, 3]]
brute((x) => (x[0] - 2) * (x[0] - 2) + 1, [[-3, 3]], { Ns: 3, finish: null }).values; // => [26, 5, 2]
```

## See Also

[`basinhopping`](basinhopping.md) escapes local minima with random hops instead of a fixed grid, and [`fminsearch`](../f-2/fminsearch.md) is the local Nelder-Mead that `finish` runs.
