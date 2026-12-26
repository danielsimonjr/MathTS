# parallelTheilSen

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/pairwise-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/pairwise-stats.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function parallelTheilSen(
  x: Vec,
  y: Vec,
  options?: DispatchOptions
): Promise<{ slope: number; intercept: number }>;
```

**See Also:** [`parallelKendallTau`](parallelKendallTau.md)
<!-- END GENERATED -->

Parallel async sibling of the Theil-Sen slope estimator.

## Details

- The pairwise slopes of all point pairs dispatch in bands through the pool once the length reaches the threshold; their median is the slope, and the result is bit-identical with the synchronous estimator.
- The result is a promise for an object containing the slope and intercept.

## Examples

### Basic Examples

```ts
const slope = await parallelTheilSen([1, 2, 3], [2, 4, 6]);
slope; // => { slope: 2, intercept: 0 }
```

All pairwise slopes of that line are 2, so the median slope is 2.

## See Also

[`parallelKendallTau`](parallelKendallTau.md) is the correlation sibling; [`linregress`](../../correlation-measures/a-n/linregress.md) is the least-squares alternative.
