# resolveDefaultWorkerScript

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/pool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/pool.ts)

**Surfaces:** package root

**Usage**

```ts
function resolveDefaultWorkerScript(): Promise<string | undefined>;
```

**See Also:** [`canUseSharedMemory`](canUseSharedMemory.md) · [`canUseWasm`](canUseWasm.md) · [`createSharedBuffer`](createSharedBuffer.md) · [`createSharedFloat64Array`](createSharedFloat64Array.md) · [`getCapabilities`](getCapabilities.md) · [`getPoolStats`](getPoolStats.md) · [`getWasmFeatures`](getWasmFeatures.md) · [`initWorkerWasm`](initWorkerWasm.md)
<!-- END GENERATED -->

Resolves the built worker script the pool must run.

## Details

- Returns the path (Node) or URL (browser) of the `dist/worker.js` bundle, or `undefined` when it cannot be located; the caller then falls back to the generic worker, whose named-kernel dispatch throws `Unknown method`.
- On Node the resolver checks three candidate URLs — the module directory, the package directory and the src-level sibling — and returns the first that exists as a file.
- In a bundler, the literal `new URL('./worker.js', import.meta.url)` is what Vite's production build rewrites into an emitted worker asset; in dev, [`viteDepsWorkerFallback`](../v/viteDepsWorkerFallback.md) repairs the prebundled `/.vite/deps/` URL.

## Examples

### Basic Examples

The promise must be awaited; the doc-test does not await yet, so this page carries no `ts` example. In a caller that awaits:

```ts
// const script = await resolveDefaultWorkerScript();
// typeof script
// expected: 'string' on Node with the built package
```

## See Also

[`viteDepsWorkerFallback`](../v/viteDepsWorkerFallback.md) fixes the dev-server URL, and [`initializePool`](initializePool.md) hands the script to the pool through the `workerScript` config field.
