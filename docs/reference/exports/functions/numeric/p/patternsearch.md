# patternsearch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/global-search/pattern-search.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/global-search/pattern-search.ts)

**Surfaces:** functions export

**Usage**

```ts
patternsearch(fun: (x: number[]) => number, x0: readonly number[], opts: PatternsearchOptions = {}): SearchResult
```

<!-- END GENERATED -->

Derivative-free pattern search minimization (MATLAB `patternsearch`).

## Details

- `patternsearch(fun, x0, opts)` polls a mesh of scaled directions around the current point, expands on success and contracts on failure — no gradient evaluations at all.
- `opts.lb`/`ub` bound, the mesh tolerances and poll scheme tune the run, and nonlinear constraints enter through `opts.nonlcon`; the result is an `OptimizeResult` whose `exitflag` mirrors MATLAB's.
- A search step (optional `opts.searchfcn`) probes promising directions before the poll, which cuts the evaluation count on smooth problems.

## Examples

### Basic Examples

```ts
patternsearch((x) => (x[0] - 2) ** 2, [0], { lb: [0], ub: [3] }).x; // => [2]
```

## See Also

[`fminsearch`](../f-2/fminsearch.md) simplex-walks instead, [`paretosearch`](paretosearch.md) fronts vector objectives, and [`direct`](../d/direct.md) partitions the box deterministically.
