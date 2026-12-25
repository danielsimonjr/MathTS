# viteDepsWorkerFallback

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/pool.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/pool.ts)

**Surfaces:** package root

**Usage**

```ts
viteDepsWorkerFallback(sibling: { readonly href: string; }): string
```

**See Also:** [`canUseSharedMemory`](../a-t/canUseSharedMemory.md) · [`canUseWasm`](../a-t/canUseWasm.md) · [`createSharedBuffer`](../a-t/createSharedBuffer.md) · [`createSharedFloat64Array`](../a-t/createSharedFloat64Array.md) · [`getCapabilities`](../a-t/getCapabilities.md) · [`getPoolStats`](../a-t/getPoolStats.md) · [`getWasmFeatures`](../a-t/getWasmFeatures.md) · [`initWorkerWasm`](../a-t/initWorkerWasm.md)
<!-- END GENERATED -->

Repairs the worker URL that the Vite dep optimizer prebundles.

## Details

- `viteDepsWorkerFallback(sibling)` returns `sibling.href` unchanged unless it contains `/.vite/deps/`. In dev, Vite's optimizer rewrites `new URL('./worker.js', import.meta.url)` into a `/.vite/deps/` URL that 404s; the fallback then returns the package file the dev server already serves: `/node_modules/@danielsimonjr/mathts-parallel/dist/worker.js`.
- [`resolveDefaultWorkerScript`](../a-t/resolveDefaultWorkerScript.md) applies it in the browser branch.

## Examples

### Basic Examples

```ts
viteDepsWorkerFallback({ href: 'http://localhost:3000/node_modules/.vite/deps/worker.js' });
// => 'http://localhost:3000/node_modules/@danielsimonjr/mathts-parallel/dist/worker.js'
viteDepsWorkerFallback({ href: 'http://localhost:3000/src/worker.js' });
// => 'http://localhost:3000/src/worker.js'
```

## See Also

[`resolveDefaultWorkerScript`](../a-t/resolveDefaultWorkerScript.md) applies the fallback in the browser branch of the resolver.
