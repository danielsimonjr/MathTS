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

Runs one GPU task serialized behind every in-flight GPU dispatch in the process.

## Details

- The reason is the **per-device LIFO error scope**: two dispatches in flight interleave destructively — the first push, the second push, the first submit-and-pop, and the first call pops the second's scope. A reduction then reports a plausible wrong number; an FFT reports a spectrum of zeros.
- The queue is one promise per process, shared by every GPU entry point in the monorepo: the hazard belongs to the device, not to any one module.
- The queue never stays poisoned: a previous dispatch's failure runs this task anyway, and the chain swallows its own rejections, so the promise of a later call resolves normally.
- The cost is close to nothing: the work serialises on a single hardware queue anyway, and the queue also stops the `BufferPool` from allocating a duplicate buffer set per concurrent caller.
- The function is asynchronous, so this page keeps its example values in prose: `await serializeGpu(task)` resolves to the task's own resolution (measured: a task returning `40 + 2` resolves the queue entry to `42`).

## Options

- None. The one argument is the task, `() => Promise<T>`.

## Examples

### Basic Examples

```ts
// const result = await serializeGpu(async () => 40 + 2);
```

## See Also

[`gpuMatmul`](../../../functions/typed/g/gpuMatmul.md) is an explicit GPU entry point that funnels through the queue, and `BufferPool` avoids a duplicate allocation set per concurrent caller.
