# @danielsimonjr/mathts-gpu

## Install

```sh
npm install @danielsimonjr/mathts-gpu
```

## Example (Node without a GPU adapter)

```ts node
import { getGpuDevice, GPUContext } from '@danielsimonjr/mathts-gpu';

const device = await getGpuDevice();
console.log(device); // null in Node

const ctx = new GPUContext();
const ok = await ctx.initialize();
console.log(ok, ctx.status); // false, 'unavailable' when no adapter is present
```

## Overview

The shared WebGPU foundation for MathTS: `GPUContext` (device/adapter
lifecycle), a shared `getGpuDevice()` singleton, `BufferPool`, `detect`
(capability probing), and a **generic** `ShaderManager` (compile/cache/pipeline
infra + a name→code shader registration API). The internal dispatch entry owns convolution, FFT and elementwise kernels. Matrix-specific WGSL (matmul/transpose/reduce) lives in
`@danielsimonjr/mathts-matrix`, which registers those shaders onto a
`ShaderManager` at backend init.

WebGPU is browser-only (`navigator.gpu`); in Node every entry point degrades
gracefully — `getGpuDevice()` resolves to `null` and `GPUContext.initialize()`
resolves `false` without throwing. When no adapter is available (Node, or
Chromium without a GPU), `GPUContext.status` is `'unavailable'` (not `'error'`),
`lastError` stays `null`, and `hasWebGPU()` becomes `false` after the first
failed probe so feature detection matches `initializeGlobalGPU()`. Use
`initializeGlobalGPUWithReason()` when you need `{ ok, reason }`. A rejected
`requestAdapter` or `requestDevice` stays `status: 'error'` with `lastError`
set — that is not a quiet fallback. `enableGpuUnavailableWarnings()` logs the
unavailable case once; it is off by default. `isGPUSuitableForMatrixOps()` is
synchronous and returns false when capabilities are omitted.

Tracked by CDG/DGT (`create-dependency-graph`) as a leaf: `matrix → gpu` and
`functions → gpu` (functions re-exports `enableGpu` / `GPU_MIN_ELEMENTS` and binds
its deterministic-mode policy to the dispatchers in `gpu/src/dispatch/`), with no back-edge from `gpu` to those packages.

## WebGL2 backend (`@danielsimonjr/mathts-gpu/webgl`)

Browsers without WebGPU can still use a GPU tier through **WebGL2**. The
`./webgl` subpath ships a render-to-texture GPGPU backend: data lives in `R32F`
(or `RG32F` for complex FFT data) textures, and every kernel is a GLSL ES 3.00
fragment shader drawn into a framebuffer. It requires `EXT_color_buffer_float`;
without it `hasWebGL2()` is `false` and callers stay on the CPU.

```ts browser
import {
  resolveGpuBackend,
  getWebGL2Backend,
  setGpuBackendPreference,
} from '@danielsimonjr/mathts-gpu/webgl';

// 'webgpu' | 'webgl2' | 'cpu' — auto walks WebGPU -> WebGL2 -> CPU.
console.log(await resolveGpuBackend());

const gl = getWebGL2Backend(); // null when WebGL2 float rendering is unavailable
const c = gl?.matmul(new Float32Array([1, 2, 3, 4]), new Float32Array([5, 6, 7, 8]), 2, 2, 2);

// Force a tier for MathTS GPU dispatch (matrix GPUBackend, functions chains/FFT).
setGpuBackendPreference('webgl2');
```

Kernels: matrix `add`, `subtract`, `multiplyElementwise`, `divideElementwise`,
`scale`, `transpose`, `matmul`; fused element-wise chains over the same op set as
the WebGPU chain kernels (`abs sin cos tan exp atan sinh tanh log log2 log10
atanh sec csc cot`, with the same IEEE domain guards); `sum`/`max`/`min`
reductions (pairwise 2x2 passes); and the Stockham radix-2 FFT. All compute in
f32.

The subpath is separate from the main entry so the WebGPU foundation bundle is
unchanged. When it is evaluated it registers itself on `globalThis`, and the
`matrix` and `functions` GPU dispatchers use that registration to reach the
WebGL2 tier, so they never import it statically (a static or literal dynamic
import would inline it into their bundles). **Load the subpath once to enable the
fallback**, for example `await import('@danielsimonjr/mathts-gpu/webgl')` during
startup (bundlers emit it as a separate lazy chunk). Until it is loaded, matrix
and functions dispatch exactly as before: WebGPU, then the CPU. `WebGL2Context` tracks context loss and restoration, and
`dispose()` releases every texture, framebuffer, program and the context itself.
