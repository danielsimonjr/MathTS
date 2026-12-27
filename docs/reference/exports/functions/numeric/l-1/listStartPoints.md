# listStartPoints

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/global-search/multi-start.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/global-search/multi-start.ts)

**Surfaces:** functions export

**Usage**

```ts
listStartPoints(set: StartPointSet, problem?: OptimProblemStructure): number[][]
```

**See Also:** [`run`](../r-2/run.md)
<!-- END GENERATED -->

Start-point sets for multi-start searches (Wolfram `listStartPoints` convention).

## Details

- `listStartPoints(set, problem?)` expands the start-point set — `RandomStartPointSet` (uniform draws inside the problem bounds, count `numStartPoints`, optional `seed`) or `CustomStartPointSet` (fixed points) — into one row per start point; a `CustomStartPointSet` needs no problem.

## Examples

### Basic Examples

A fixed two-point set:

```ts
listStartPoints(new CustomStartPointSet([[0], [1]])).length; // => 2
```

## See Also

[`brute`](../b-1/brute.md) and [`direct`](../d/direct.md) grid the box instead of sampling starts.
