# viteDepsWorkerFallback

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/pool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/pool.ts)

**Surfaces:** package root

**Usage**

```ts
viteDepsWorkerFallback(sibling: { readonly href: string; }): string
```

**See Also:** [`canUseSharedMemory`](canUseSharedMemory.md) · [`canUseWasm`](canUseWasm.md) · [`createSharedBuffer`](createSharedBuffer.md) · [`createSharedFloat64Array`](createSharedFloat64Array.md) · [`getCapabilities`](getCapabilities.md) · [`getPoolStats`](getPoolStats.md) · [`getWasmFeatures`](getWasmFeatures.md) · [`initWorkerWasm`](initWorkerWasm.md)
<!-- END GENERATED -->

Returns the worker URL a Vite dev server can serve.

## Details

- `viteDepsWorkerFallback(sibling)` copies its argument when the sibling `worker.js` URL is healthy, and repairs the one case that is not: when Vite's dep optimizer rewrote `import.meta.url` into `/.vite/deps/` — a relative URL that 404s — it builds the package file URL `/node_modules/@danielsimonjr/mathts-parallel/dist/worker.js` against the sibling and returns that.
- The function is pure: it reads nothing and caches nothing, so [`resolveDefaultWorkerScript`](resolveDefaultWorkerScript.md) calls it on every browser resolution.

## Examples

### Basic Examples

```ts
viteDepsWorkerFallback({ href: 'https://example.com/assets/.vite/deps/worker.js' }); // => 'https://example.com/node_modules/@danielsimonjr/mathts-parallel/dist/worker.js'
viteDepsWorkerFallback({ href: 'https://example.com/assets/worker.js' }); // => 'https://example.com/assets/worker.js'
```

## See Also

[`resolveDefaultWorkerScript`](resolveDefaultWorkerScript.md) applies this fallback while it resolves the worker script.
