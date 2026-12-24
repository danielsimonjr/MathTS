# runScalarSearch

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/scalar/scalar-search.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/scalar/scalar-search.ts)

**Surfaces:** functions export

**Usage**

```ts
function runScalarSearch(
  problem: ScalarSearchRunProblem,
  options: ScalarSearchRunOptions
): Promise<ScalarSearchResult>;
```

**See Also:** [`searchScalars`](searchScalars.md)
<!-- END GENERATED -->

Drives the scalar symbolic regression to its final result in one awaited call.

## Details

- Returns `Promise<ScalarSearchResult>`; internally it consumes the [`searchScalars`](searchScalars.md) generator, so the option surface is the same (`seed` or `rng`, never both; `loss`, `maxEvaluations`, `restarts`, `expressionSpec`, ...).
- `options.resumeFrom` takes a JSON-serializable snapshot of an earlier run and continues from its state; the snapshot carries its own seed and continues the same stream.
- A bad option (a non-finite `bestLossFactor`, a variable with no `Float64Array` column, both `seed` and `rng`) throws `RangeError` before any evolution starts.
- The result carries the Pareto `front`, the `stopReason` (`'max-evaluations'`, `'max-iterations'`, `'early-stop'`, `'cancelled'`, ...) and the evaluation count.

## Examples

### Basic Examples

In a caller that awaits the promise (the doc-test does not await yet, so this page carries no `ts` example):

```ts
// const result = await runScalarSearch(problem, options);
// String(result.expressions?.at(-1));
```

## See Also

[`searchScalars`](searchScalars.md) exposes the generation-by-generation progress, and [`fitScalarParameters`](../a-f/fitScalarParameters.md) fits one tree.
