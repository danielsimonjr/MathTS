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

Resolves the path of the built worker script (`dist/worker.js`).

## Details

- `resolveDefaultWorkerScript()` returns the file path (Node) or the URL (browser) of the worker bundle that runs the registered MathTS kernels, or `undefined` when it cannot locate one. A pool built without this script falls back to the generic worker, whose named-method dispatch throws `Unknown method "..."`.
- In Node it probes the sibling `worker.js`, `../dist/worker.js` and `../../dist/worker.js` beside the running module and returns the first file that exists. In a browser it reads the sibling URL, and when Vite's dep optimizer rewrote it into `/.vite/deps/` — a URL that 404s — it points at the package file the dev server serves through [`viteDepsWorkerFallback`](viteDepsWorkerFallback.md).
- The function reads no pool state and builds nothing; it is a pure resolution step for pool construction.

## Examples

### Basic Examples

In a caller that awaits the promise:

```ts
// const script = await resolveDefaultWorkerScript();
// a string path or URL when the worker bundle exists, undefined otherwise.
```

## See Also

[`viteDepsWorkerFallback`](viteDepsWorkerFallback.md) is the browser-side repair this resolution applies.
