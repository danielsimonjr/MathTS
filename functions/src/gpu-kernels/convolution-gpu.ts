/**
 * WebGPU large 1D convolution and cross-correlation via f32 Stockham radix-2 FFT (Wave 5.2).
 *
 * Separate shader module from `fft-gpu.ts` per the optimization plan collision matrix.
 * Uses an on-GPU forward Stockham FFT of both zero-padded operands, pointwise complex
 * multiplication, and inverse Stockham FFT inside a single command encoder and single
 * `queue.submit()`, paying only one upload and one readback.
 *
 * Threshold: `CONVOLVE_GPU_MIN_ELEMENTS = 1_048_576` (padded power-of-two FFT length >= 2^20).
 * Below that threshold, or whenever `enableGpu()` is off, WebGPU is unavailable, or device
 * limits / validation fail, returns `null` so the caller uses exact f64 CPU execution.
 *
 * @packageDocumentation
 */
import {
  getGpuDevice,
  getGlobalGPUContext,
  ShaderManager,
  BufferPool,
  serializeGpu,
  type GPUContextOptions,
  type GPUBuffer,
  type GPUDevice,
} from '@danielsimonjr/mathts-gpu';
import { implicitGpuAllowed } from './implicit.js';

const WORKGROUP_SIZE = 64;

/**
 * Minimum padded power-of-two FFT length for GPU convolution / correlation (`2^20 = 1,048,576`).
 * Transfer + 3× FFT passes amortize only on million-point inputs.
 */
export const CONVOLVE_GPU_MIN_ELEMENTS = 1_048_576;

const CONV_FFT_KEY = 'conv:stockham';
const CONV_CMUL_KEY = 'conv:cmul';

const CONV_STOCKHAM_WGSL = `
  @group(0) @binding(0) var<storage, read> src: array<vec2<f32>>;
  @group(0) @binding(1) var<storage, read_write> dst: array<vec2<f32>>;
  @group(0) @binding(2) var<uniform> params: vec4<u32>; // n, ns, inverse, _

  fn cmul(a: vec2<f32>, b: vec2<f32>) -> vec2<f32> {
    return vec2<f32>(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x);
  }

  @compute @workgroup_size(${WORKGROUP_SIZE})
  fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let n = params.x;
    let ns = params.y;
    let half = n / 2u;
    let i = gid.x;
    if (i >= half) { return; }

    let sgn = select(-1.0, 1.0, params.z == 1u);
    let angle = sgn * 2.0 * 3.14159265358979323846 * f32(i % ns) / f32(ns * 2u);
    let tw = vec2<f32>(cos(angle), sin(angle));

    let v0 = src[i];
    let v1 = cmul(src[i + half], tw);

    let idxD = (i / ns) * ns * 2u + (i % ns);
    dst[idxD] = v0 + v1;
    dst[idxD + ns] = v0 - v1;
  }
`;

const CONV_CMUL_WGSL = `
  @group(0) @binding(0) var<storage, read> a: array<vec2<f32>>;
  @group(0) @binding(1) var<storage, read> b: array<vec2<f32>>;
  @group(0) @binding(2) var<storage, read_write> out: array<vec2<f32>>;
  @group(0) @binding(3) var<uniform> params: vec4<u32>; // n, _, _, _

  @compute @workgroup_size(${WORKGROUP_SIZE})
  fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
    let n = params.x;
    let i = gid.x;
    if (i >= n) { return; }
    let va = a[i];
    let vb = b[i];
    out[i] = vec2<f32>(va.x * vb.x - va.y * vb.y, va.x * vb.y + va.y * vb.x);
  }
`;

interface ConvGpuResources {
  device: GPUDevice;
  shaders: ShaderManager;
  pool: BufferPool;
  stageUniforms: Map<string, GPUBuffer[]>;
  lengthUniforms: Map<number, GPUBuffer>;
}

let convResources: ConvGpuResources | null = null;

async function getConvResources(options?: GPUContextOptions): Promise<ConvGpuResources | null> {
  const device = await getGpuDevice(options);
  if (!device) return null;
  if (convResources && convResources.device === device) return convResources;

  if (convResources) resetGpuConvolution();

  const ctx = getGlobalGPUContext();
  const shaders = new ShaderManager(ctx);
  shaders.registerShader(CONV_FFT_KEY, CONV_STOCKHAM_WGSL);
  shaders.registerShader(CONV_CMUL_KEY, CONV_CMUL_WGSL);
  shaders.precompileRegistered();

  convResources = {
    device,
    shaders,
    pool: new BufferPool(ctx),
    stageUniforms: new Map(),
    lengthUniforms: new Map(),
  };
  return convResources;
}

/** Release cached GPU convolution shaders, uniform buffers, and pooled storage buffers. */
export function resetGpuConvolution(): void {
  if (!convResources) return;
  for (const bufs of convResources.stageUniforms.values()) bufs.forEach((b) => b.destroy());
  for (const b of convResources.lengthUniforms.values()) b.destroy();
  convResources.pool.destroy();
  convResources = null;
}

function stageUniformsFor(res: ConvGpuResources, n: number, inverse: boolean): GPUBuffer[] {
  const key = `${n}:${inverse ? 1 : 0}`;
  const cached = res.stageUniforms.get(key);
  if (cached) return cached;

  const stages = Math.log2(n);
  const bufs: GPUBuffer[] = [];
  for (let s = 0, ns = 1; s < stages; s++, ns *= 2) {
    const u = res.device.createBuffer({
      size: 16,
      usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
      label: `conv-stage-${s}`,
    });
    res.device.queue.writeBuffer(u, 0, new Uint32Array([n, ns, inverse ? 1 : 0, 0]));
    bufs.push(u);
  }
  res.stageUniforms.set(key, bufs);
  return bufs;
}

function lengthUniformFor(res: ConvGpuResources, n: number): GPUBuffer {
  const cached = res.lengthUniforms.get(n);
  if (cached) return cached;

  const u = res.device.createBuffer({
    size: 16,
    usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
    label: `conv-len-${n}`,
  });
  res.device.queue.writeBuffer(u, 0, new Uint32Array([n, 0, 0, 0]));
  res.lengthUniforms.set(n, u);
  return u;
}

function nextPowerOfTwo(n: number): number {
  let p = 1;
  while (p < n) p *= 2;
  return p;
}

/** Options for GPU convolution/correlation dispatch (`gpu` overrides `enableGpu()`). */
export interface GpuConvolveOptions extends GPUContextOptions {
  /** Force the GPU on/off for this call, ignoring the global `enableGpu()` flag. */
  gpu?: boolean;
}

/**
 * Compute full 1D real linear convolution (`correlate = false`) or cross-correlation
 * (`correlate = true`, matching `numpy.correlate(..., 'full')`) on the GPU via f32
 * Stockham radix-2 FFT (Wave 5.2).
 *
 * Returns `null` (never throws) whenever `enableGpu()` is off (unless `options.gpu === true`),
 * the padded FFT length is below `CONVOLVE_GPU_MIN_ELEMENTS` (`1,048,576`), inputs are empty,
 * or WebGPU is unavailable / exceeds device limits.
 */
export function convolveGpuDispatch(
  a: readonly number[] | Float64Array,
  b: readonly number[] | Float64Array,
  correlate = false,
  options?: GpuConvolveOptions
): Promise<Float64Array | null> {
  if (!implicitGpuAllowed(options)) return Promise.resolve(null);
  const na = a.length;
  const nb = b.length;
  if (na === 0 || nb === 0) return Promise.resolve(null);
  const fullLen = na + nb - 1;
  const fftLen = nextPowerOfTwo(fullLen);
  if (fftLen < CONVOLVE_GPU_MIN_ELEMENTS) return Promise.resolve(null);

  return serializeGpu(() => convolveGpuDispatchImpl(a, b, fullLen, fftLen, correlate, options));
}

async function convolveGpuDispatchImpl(
  a: readonly number[] | Float64Array,
  b: readonly number[] | Float64Array,
  fullLen: number,
  fftLen: number,
  correlate: boolean,
  options?: GpuConvolveOptions
): Promise<Float64Array | null> {
  const bytes = fftLen * 8; // vec2<f32>
  const halfWorkgroups = Math.ceil(fftLen / 2 / WORKGROUP_SIZE);
  const fullWorkgroups = Math.ceil(fftLen / WORKGROUP_SIZE);

  let res: ConvGpuResources | undefined;
  let bufA: GPUBuffer | undefined;
  let bufB: GPUBuffer | undefined;
  let bufTmp: GPUBuffer | undefined;
  let staging: GPUBuffer | undefined;
  let scopePushed = false;
  let scopePopped = false;

  try {
    const r = await getConvResources(options);
    if (!r) return null;
    res = r;
    const { device, shaders, pool } = r;

    const limits = device.limits;
    if (fullWorkgroups > limits.maxComputeWorkgroupsPerDimension) return null;
    if (bytes > limits.maxStorageBufferBindingSize) return null;
    if (bytes > limits.maxBufferSize) return null;

    const fwdStages = stageUniformsFor(r, fftLen, false);
    const invStages = stageUniformsFor(r, fftLen, true);
    const lenUniform = lengthUniformFor(r, fftLen);

    const packedA = new Float32Array(fftLen * 2);
    for (let i = 0; i < a.length; i++) packedA[i * 2] = a[i];

    const packedB = new Float32Array(fftLen * 2);
    if (correlate) {
      const last = b.length - 1;
      for (let i = 0; i < b.length; i++) packedB[i * 2] = b[last - i];
    } else {
      for (let i = 0; i < b.length; i++) packedB[i * 2] = b[i];
    }

    device.pushErrorScope('validation');
    scopePushed = true;

    bufA = pool.acquireStorageBuffer(bytes, 'conv-a', true, true);
    bufB = pool.acquireStorageBuffer(bytes, 'conv-b', true, true);
    bufTmp = pool.acquireStorageBuffer(bytes, 'conv-tmp', true, true);
    staging = pool.acquireStagingBuffer(bytes, 'conv-staging');

    device.queue.writeBuffer(bufA, 0, packedA);
    device.queue.writeBuffer(bufB, 0, packedB);

    const fftPipeline = shaders.getRegisteredPipeline(CONV_FFT_KEY);
    const cmulPipeline = shaders.getRegisteredPipeline(CONV_CMUL_KEY);
    const encoder = device.createCommandEncoder({ label: 'conv-fft' });

    const runFft = (
      primary: GPUBuffer,
      scratch: GPUBuffer,
      stages: GPUBuffer[],
      tag: string
    ): GPUBuffer => {
      let src = primary;
      let dst = scratch;
      for (let s = 0; s < stages.length; s++) {
        const bg = device.createBindGroup({
          layout: fftPipeline.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: src } },
            { binding: 1, resource: { buffer: dst } },
            { binding: 2, resource: { buffer: stages[s] } },
          ],
        });
        const pass = encoder.beginComputePass({ label: `${tag}-${s}` });
        pass.setPipeline(fftPipeline);
        pass.setBindGroup(0, bg);
        pass.dispatchWorkgroups(halfWorkgroups);
        pass.end();
        [src, dst] = [dst, src];
      }
      return src;
    };

    // Forward FFT of A -> ends in specA (either bufA or bufTmp); ensure specA sits in bufA
    // so bufTmp stays free for FFT(B).
    let specA = runFft(bufA, bufTmp, fwdStages, 'conv-fft-a');
    if (specA !== bufA) {
      encoder.copyBufferToBuffer(specA, 0, bufA, 0, bytes);
      specA = bufA;
    }

    // Forward FFT of B -> ends in specB (either bufB or bufTmp)
    const specB = runFft(bufB, bufTmp, fwdStages, 'conv-fft-b');
    const cmulDst = specB === bufB ? bufTmp : bufB;

    // Pointwise complex multiply specA * specB -> cmulDst
    const cmulBg = device.createBindGroup({
      layout: cmulPipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: specA } },
        { binding: 1, resource: { buffer: specB } },
        { binding: 2, resource: { buffer: cmulDst } },
        { binding: 3, resource: { buffer: lenUniform } },
      ],
    });
    const cmulPass = encoder.beginComputePass({ label: 'conv-cmul' });
    cmulPass.setPipeline(cmulPipeline);
    cmulPass.setBindGroup(0, cmulBg);
    cmulPass.dispatchWorkgroups(fullWorkgroups);
    cmulPass.end();

    // Inverse FFT of cmulDst using specA (bufA) as ping-pong scratch
    const outBuf = runFft(cmulDst, specA, invStages, 'conv-ifft');

    encoder.copyBufferToBuffer(outBuf, 0, staging, 0, bytes);
    device.queue.submit([encoder.finish()]);

    const validationError = await device.popErrorScope();
    scopePopped = true;
    if (validationError) return null;

    await staging.mapAsync(GPUMapMode.READ, 0, bytes);
    const packed = new Float32Array(staging.getMappedRange(0, bytes).slice(0));
    staging.unmap();

    const out = new Float64Array(fullLen);
    const invN = 1 / fftLen;
    for (let i = 0; i < fullLen; i++) {
      out[i] = packed[i * 2] * invN;
    }
    return out;
  } catch {
    return null;
  } finally {
    if (res && scopePushed && !scopePopped) {
      try {
        await res.device.popErrorScope();
      } catch {
        /* device already gone */
      }
    }
    if (res) {
      if (bufA) res.pool.release(bufA);
      if (bufB) res.pool.release(bufB);
      if (bufTmp) res.pool.release(bufTmp);
      if (staging) res.pool.release(staging);
    }
  }
}
