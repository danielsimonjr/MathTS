# @danielsimonjr/mathts-gpu

## 0.5.2

### Patch Changes

- ee84e28: Move implicit dispatch and WebGL2 fallback into the GPU package. Keep deterministic mode controlled by each caller.

## 0.5.1

### Patch Changes

- 412a217: Harden GPU buffer-pool eviction, WebGL2 resource limits, shader op lookup, and matrix GPU batch/sync size handling.

## 0.5.0

### Minor Changes

- 168eddb: Add a WebGL2 backend to `@danielsimonjr/mathts-gpu`, published as the new `@danielsimonjr/mathts-gpu/webgl` subpath. It runs GLSL ES 3.00 kernels on `R32F`/`RG32F` float textures and covers the matrix GPU ops, the functions fused element-wise chains and `sum`/`max`/`min` reductions, and the Stockham FFT. `resolveGpuBackend()` implements the `WebGPU -> WebGL2 -> CPU` chain, and `setGpuBackendPreference()` forces a tier. Matrix `GPUBackend`/`GPUMatrixBackend` and the functions GPU dispatchers fall back to WebGL2 when WebGPU is unavailable, once `@danielsimonjr/mathts-gpu/webgl` has been imported.

## 0.4.2

### Patch Changes

- bba1053: Record the workerpool source refactors since `0.6.0` (the `#2757` splits of the pool, worker operations and numeric kernels) and the gpu `detect.ts` cast cleanup in `#2854` since `0.4.1`, so the release source-version check accepts both packages (Refs #1806).

## 0.4.1

### Patch Changes

- 7704089: Publish the source changes that were missing from the previous npm versions so that the runtime dependencies expose the contracts used by the functions bundle. Compute determinants, means, and covariances without premature overflow. Apply instance precision to BigNumber arithmetic, simplify exact radical identities before numerical approximation, and clarify errors for untracked autodiff operands.

## 0.4.0

### Minor Changes

- b95de8a: **Breaking:** Node 20 is dropped (`engines.node` >=22.12); packed-consumer contract (#886, #888, #890, #893, #905, #912, #914, #916, #930).
  
  Every package sets `engines.node` to `>=22.12`, and CI tests 22.x and 24.x.
  
  Every `exports` entry gains a `default` condition equal to `import`, so `require()` of the ES build works at run time on Node >= 22.12 (`mathts-wasm` has top-level await and stays import-only). Node 22.12 prints an `ExperimentalWarning` for it; 22.13 and later do not. On Node 22.11 and earlier, `require()` reports `ERR_REQUIRE_ESM`; use `import()`. TypeScript accepts the `require()` of these packages from CommonJS under `moduleResolution: nodenext`; `node16` reports TS1471. Issue #736 closed docs-only because its acceptance allowed documenting ESM-only; the `default` condition is the `require(esm)` fix.
  
  Published `.d.ts` files name no Node, workerpool, DOM or WebGPU global, so strict `tsc` with no `@types/node` passes. The `mathts-gpu` handle types are the WebGPU global types when the consumer has them, and interfaces of the package when it has not. `mathts-workerpool` ships a `browser` build (the worker is one classic script), so a bundler pulls no Node builtin into `mathts-compat`. README code fences carry a runtime tag. `functions/evaluate` is not a size saving; use `mathts-expression` for a small bundle.

## 0.3.0

### Minor Changes

- ea94cc4: GPU init without an adapter now reports `GPUContext.status === 'unavailable'` instead of `'error'`, updates `hasWebGPU()` after a failed adapter probe, adds `initializeGlobalGPUWithReason()`, and makes `isGPUSuitableForMatrixOps()` safe with no arguments. A rejected `requestAdapter` or `requestDevice` stays `'error'` with `lastError` set. `enableGpuUnavailableWarnings()` is off by default.

### Patch Changes

- a07bf29: Packaging P2 (dogfood G29): ship LICENSE in tarballs, homepage/bugs links, `exports['./package.json']`, honest `sideEffects`, JS source maps from tsdown, and workerpool types that typecheck without `@types/node` (via updated `@danielsimonjr/workerpool` patch).

## 0.2.1

### Patch Changes

- a13ce7e: The published `.d.ts` files now carry explicit `.js` extensions on relative imports, so a consumer on `moduleResolution` `node16` or `nodenext` can use them.
  
  Declaration emit runs under `module`/`moduleResolution` `nodenext` (`tsconfig.dts.base.json`). `tsc` copies a relative specifier into the `.d.ts` verbatim and synthesises one for an inferred type, so the emit mode is what decides whether the extension is there. An extensionless relative import in `src` is now a build error instead of a silent consumer break. A NodeNext consumer type check of the packed tarballs reported 60 errors before this change (53 TS2834, 7 TS2709) and reports 0 after it.
  
  `@danielsimonjr/mathts-functions` also imports `Decimal` and `Complex` as named exports of `decimal.js` and `complex.js`. NodeNext resolves those two packages as CommonJS, where the default export is a namespace and not usable as a type (TS2709).

## 0.2.0

### Minor Changes

- ea044c4: Add a **GPU FFT** (radix-2 Stockham autosort, f32) and fix a threshold bug that was silently
  pessimising `parallelFFT` on the CPU.

  **GPU FFT.** Stockham rather than textbook Cooley-Tukey because it is _self-sorting_: each pass
  scatters into a second buffer, so the output arrives in natural order with **no bit-reversal
  pass** — a bit-reversal is a pure memory shuffle, the one thing a GPU is worst at. All log₂(n)
  passes go into one encoder and one submit. `parallelFFT` / `parallelIFFT` route through it when
  you opt in with `enableGpu()`; with the flag off (the default) they are bit-identical f64.

  Measured against `fftCoreFloat64` (the flat f64 core `parallelFFT` runs on this thread), warm
  JIT, Chrome / NVIDIA Pascal — regenerate with `functions/tests/gpu-fft-bench.browser.test.ts`:

  | n         | CPU f64  | GPU f32  | speedup   |
  | --------- | -------- | -------- | --------- |
  | 65,536    | 16.8 ms  | 14.4 ms  | 1.17×     |
  | 262,144   | 53.4 ms  | 24.0 ms  | **2.23×** |
  | 524,288   | 87.8 ms  | 30.5 ms  | **2.88×** |
  | 1,048,576 | 253.1 ms | 79.7 ms  | **3.18×** |
  | 2,097,152 | 399.9 ms | 116.3 ms | **3.44×** |

  **~2.2–3.4× above the threshold**, and the ratio is genuinely noisy run to run — there is no
  single hero number. f32 error is ~4e-7 peak-relative, even across 20 stages (error growth per
  stage was the risk that could have killed the kernel; Stockham is well-behaved).

  **The FFT's threshold is 262,144 — deliberately higher than `GPU_MIN_ELEMENTS` (65,536).** At
  65,536 the GPU wins by only 1.17×: inside the noise, and nowhere near enough to justify dropping
  f64 for f32. An FFT makes log₂(n) passes over the data, so it amortises the upload more slowly
  than the memory-bound element-wise chain. Sharing one threshold would have been convenient and
  wrong. Below it — and for non-power-of-two lengths, which chirp-z handles — it returns `null` and
  you keep the exact f64 path.

  **Fixed: `parallelFFT` ignored its own tuned threshold.** `shouldParallelize(paddedLength)` was
  called without the op name, so `DEFAULT_THRESHOLD_BY_OP`'s benchmark-tuned `parallelFFT: 'never'`
  was never consulted and the global 50,000 threshold applied instead — every transform above 50k
  silently took the four-step worker path. That path does not pay: **n=2¹⁸, 156 ms via workers vs
  77 ms on this thread** (2× slower) in Chrome; a wash in Node. The tuned decision was right and
  simply never read.

  **`@danielsimonjr/mathts-gpu` now exports `serializeGpu`.** The WebGPU error scope is a _per-device
  LIFO stack_, so two dispatches in flight pop each other's scope and a real validation error can go
  unobserved — returning a zero-filled buffer as a plausible result (for an FFT: a silently empty
  spectrum). The queue must therefore be shared across the whole GPU surface, not per-module.

  Also exported: `fftGpuDispatch`, `resetGpuFft`, `GpuFftOptions`, `GpuFftResult`.

## 0.1.1

### Patch Changes

- **Fix: published types did not compile on current TypeScript.**

  Found by compiling the _actually-packed artifacts_ against TypeScript 7 with
  `skipLibCheck: false`, in a clean project — not by checking the repo, which passes for
  reasons a consumer does not share.

  - **Duplicate WebGPU identifiers.** `gpu`/`matrix` shipped a hard
    `/// <reference types="@webgpu/types" />`. TypeScript ≥ 7's `lib.dom` now declares WebGPU
    itself, so the reference collided (`TS2300: Duplicate identifier 'GPUCommandBufferDescriptor'`).
    The reference is gone; `@webgpu/types` is now an **optional peerDependency** — modern TS
    supplies the types from `lib.dom`, and consumers on older TS can add the package.
  - **`ObjectWrappingMap` / `PartitionedMap` did not implement `Map`.** They assigned
    `[Symbol.iterator]` in the constructor through a cast, so it never appeared in the emitted
    type: `implements Map<K, V>` was a lie that only broke downstream (`TS2420`). Both now
    declare a real `[Symbol.iterator]()` whose return type is **derived from `Map` itself**
    (`ReturnType<Map<K, V>[typeof Symbol.iterator]>`), so it stays correct across TS versions —
    older libs say `IterableIterator`, TS ≥ 5.6 says `MapIterator` (which also needs
    `[Symbol.dispose]`).
  - **`functions` shipped a dangling import.** Its emitted `.d.ts` referenced `../types/index.js`,
    but the package's `files` only included `dist/`, so the module did not exist for consumers
    (`TS2307`). `types/` is now shipped.
