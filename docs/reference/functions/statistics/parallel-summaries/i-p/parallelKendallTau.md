# parallelKendallTau

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/pairwise-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/pairwise-stats.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function parallelKendallTau(x: Vec, y: Vec, options?: DispatchOptions): Promise<number>;
```

**See Also:** [`parallelTheilSen`](parallelTheilSen.md)
<!-- END GENERATED -->

Parallel async sibling of `kendallTau`: Kendall's tau-b through pool bands.

## Details

- The O(n^2) pair comparisons split into balanced upper-triangular bands through the shared pool once the length reaches the dispatch threshold, and fall back inline below it; the result is bit-identical with the synchronous `kendallTau`.
- Fewer than 2 points, NaN inputs or an all-tied sample give NaN; unequal lengths throw; the result is a promise.

## Examples

### Basic Examples

In a caller that awaits the promise:

```ts
// const tau = await parallelKendallTau([1, 2, 3], [2, 4, 6]);
```

That pair gives the perfect rank agreement tau = 1.

## See Also

[`kendalltau`](../../correlation-measures/a-n/kendalltau.md) is the synchronous form; [`parallelTheilSen`](parallelTheilSen.md) is the slope sibling.
