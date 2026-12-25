# serializeGpu

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-gpu`](https://www.npmjs.com/package/@danielsimonjr/mathts-gpu)

**Source:** [`gpu/src/serialize.ts`](https://github.com/danielsimonjr/MathTS/blob/main/gpu/src/serialize.ts)

**Surfaces:** package root

**Usage**

```ts
function serializeGpu<T>(task: () => Promise<T>): Promise<T>;
```

<!-- END GENERATED -->

Run one GPU task on the single process-wide serialization queue.

## Details

- Returns `Promise<T>`; the task runs after every previously queued GPU dispatch has settled, because `pushErrorScope`/`popErrorScope` is a per-device LIFO stack and two in-flight dispatches interleave destructively.
- A previous dispatch's failure does not skip this task (`queue.then(task, task)`), and one rejection never poisons the chain for the tasks behind it.
- Every GPU entry point in the monorepo funnels through this one queue; the cost is near zero because the hardware queue serializes the work anyway.

## Examples

In a caller that awaits the promise (the doc-test does not await yet, so this page carries no `ts` example):

```ts
// const value = await serializeGpu(async () => { /* one GPU dispatch */ });
```

## See Also

[`getGpuDevice`](getGpuDevice.md), [`initializeGlobalGPU`](initializeGlobalGPU.md).
