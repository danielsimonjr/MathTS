# terminateStatistics

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/collection.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/collection.ts)

**Surfaces:** functions export

**Usage**

```ts
function terminateStatistics(): Promise<void>;
```

**See Also:** [`initializeStatistics`](../i-p/initializeStatistics.md)
<!-- END GENERATED -->

Terminates the worker pool the parallel statistics functions run on.

## Details

- Waiting on `terminateStatistics()` stops the pool workers and frees their resources; the functions re-create the pool transparently on the next call.
- It returns `Promise<void>`.
- The matching setup is [`initializeStatistics`](../i-p/initializeStatistics.md).

## Examples

### Basic Examples

```ts
initializeStatistics().then(() => terminateStatistics());
```

## See Also

[`initializeStatistics`](../i-p/initializeStatistics.md) brings the pool up.
