# @danielsimonjr/mathts-parallel

Run [MathTS](https://github.com/danielsimonjr/mathts) computations on Node.js worker
threads or browser Web Workers. Import `ComputePool`, `MathWorkerPool` and the transfer
helpers from `@danielsimonjr/mathts-parallel`.

## Install

```sh
npm install @danielsimonjr/mathts-parallel
```

## Example

```ts node
import { computePool } from '@danielsimonjr/mathts-parallel';

await computePool.initialize();
const data = new Float64Array([1, 2, 3, 4, 5]);
const { result: total } = await computePool.sum(data);
console.log(total);
await computePool.terminate();
```

## What it provides

- `ComputePool` for chunked work over `Float64Array` data (parallel only when an op's
  threshold is met — most element-wise defaults are `'never'` / sequential).
- Workers start on the first parallel dispatch (including `{ forceParallel: true }`);
  `await pool.initialize()` is optional but still supported.
- After `await pool.terminate()`, call `await pool.initialize()` before reusing the pool.
- `DEFAULT_THRESHOLD_BY_OP`, `resolveOpThreshold`, standalone `parallel*` helpers, and
  bitwise ops.
- `WorkerPool`, the low-level pool that `execute(data, transferables?, timeoutMs?)` runs on:
  opt-in per-task timeouts with hung-worker replacement. A call that waits in the queue is
  covered by its timeout too, and `terminate()` cancels the timers and stops a worker that
  was still starting. `@danielsimonjr/mathts-functions` uses it for `searchScalars`
  (`parallel` option). Construction requires a non-empty `workerScript` (worker entry path
  or `file://` URL string, not a `URL` object). Omit it and construction throws
  `TypeError` before any worker starts. The third constructor argument
  `{ workerType: 'process' }` starts Node child processes in place of worker threads; the
  script then uses `process.on('message')` and `process.send`. For chunked numeric work prefer `ComputePool`,
  which wires the worker script for you.

## Vite / browser workers

Both `ComputePool` and `MathWorkerPool` locate the bundled worker automatically.
Vite selects the browser build and emits the worker as an asset in production.
During development, the resolver accounts for Vite's dependency prebundling.
Use an ES2022 or newer build target for the top-level `await` in this example.

```ts browser
import { ComputePool } from '@danielsimonjr/mathts-parallel';

const pool = new ComputePool({ maxWorkers: 4 });
try {
  const { result } = await pool.sin(new Float64Array(65_536), { forceParallel: true });
  console.log(result.length); // 65536
} finally {
  await pool.terminate();
}
```

### Migrating from the worker subpath

**Breaking change.** The `./worker` export has been removed. In Vite, delete the
`/worker?url` import and omit the corresponding `workerScript` option as shown above.
If you need the script location explicitly, `await resolveDefaultWorkerScript()`
returns a file path on Node.js, a URL in the browser or `undefined` if resolution fails.

```ts node
import { ComputePool, resolveDefaultWorkerScript } from '@danielsimonjr/mathts-parallel';

const large = new Float64Array(65_536).fill(0.5);
const workerScript = await resolveDefaultWorkerScript();
if (!workerScript) throw new Error('Cannot locate the MathTS worker');
const pool = new ComputePool({ workerScript, maxWorkers: 2 });
try {
  const { result, parallelized } = await pool.sin(large, { forceParallel: true });
  console.log(result.length, parallelized); // 65536 true
} finally {
  await pool.terminate();
}
```

## Worker pool

Use `MathWorkerPool` to dispatch individual tasks. The lifecycle helpers below manage
the shared `mathWorkerPool` instance. For a pool with its own configuration and
lifetime, use `new MathWorkerPool(...)` and call `terminate()` on that instance.

```ts node
import {
  MathWorkerPool,
  initializePool,
  terminatePool,
  getPoolStats,
} from '@danielsimonjr/mathts-parallel';

const pool = await initializePool({ maxWorkers: 2 });
const stats = getPoolStats();
console.log(pool instanceof MathWorkerPool, stats.totalWorkers >= 0);
await terminatePool();
```

### Relationship to the workerpool fork

The former `@danielsimonjr/mathts-workerpool` package is part of
`@danielsimonjr/mathts-parallel`. Task queueing uses the bundled
`@danielsimonjr/workerpool@10.2.2` (Apache-2.0, see `vendored-workerpool/LICENSE`
and `vendored-workerpool/NOTICE`). To set a deadline for an individual task,
pass `{ taskTimeout: ms }` as the third argument to `MathWorkerPool.exec`.

### Worker pool exports

| Name                                                                                       | Role                                                                    |
| ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| `MathWorkerPool`                                                                           | Pool class                                                              |
| `mathWorkerPool`                                                                           | Default singleton                                                       |
| `initializePool` / `terminatePool`                                                         | Lifecycle                                                               |
| `DEFAULT_WORKER_CONFIG`                                                                    | `{ parallelThreshold: 10000, chunkSize: 5000, taskTimeout: 300000, … }` |
| `getCapabilities`, `canUseWasm`, `canUseSharedMemory`                                      | Environment probes                                                      |
| `transferFloat64`, `transferTypedArray`, `transferArrayBuffer`, `createSharedFloat64Array` | Zero-copy transfers                                                     |
| `getPoolStats`                                                                             | Pool statistics                                                         |
| `chunkTyped`, `chunkPairTyped`, `forEachMultiIndex`                                        | Typed-array chunking helpers (also used by `ComputePool`)               |
| `tensordotRange`, `matmulSequential`                                                       | Worker-side numeric kernels                                             |

These helpers are part of the stable public API. The worker scripts are internal assets.

## License

MIT (c) Daniel Simon Jr.
