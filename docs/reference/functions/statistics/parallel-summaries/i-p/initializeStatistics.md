# initializeStatistics

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/collection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/collection.ts)

**Surfaces:** functions export

**Usage**

```ts
function initializeStatistics(): Promise<void>;
```

**See Also:** [`terminateStatistics`](../q-t/terminateStatistics.md)
<!-- END GENERATED -->

Initializes the worker pool the parallel statistics functions run on.

## Details

- The call creates the pool entries that `parallelStatSum`, `parallelStatMean` and their siblings dispatch into; the pool starts on its first use without them.
- It returns `Promise<void>`; `await` it before the first warm-up call of a benchmark.
- The matching teardown is [`terminateStatistics`](../q-t/terminateStatistics.md).

## Examples

### Basic Examples

Await the call before the first parallel summary of a session, and the pool
entries exist from the first dispatch:

```ts
await initializeStatistics();
await terminateStatistics();
```

## See Also

[`terminateStatistics`](../q-t/terminateStatistics.md) shuts the pool down; [`parallelStatMean`](parallelStatMean.md) is one of the functions the pool serves.
