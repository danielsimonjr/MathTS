import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { setDeterministic } from '@danielsimonjr/mathts-core';
import {
  WASM_ELEMENTWISE_OPS,
  WASM_ELEMENTWISE_THRESHOLD,
  elementwiseUnaryDispatch,
  elementwiseChainDispatch,
  resetElementwiseScratch,
  type WasmElementwiseOp,
} from '../../src/platform/wasm-elementwise.js';
import { overrideWasmPolicy } from '../../src/platform/wasm-policy.js';
import {
  WasmModuleLoader,
  getLoadedWasmModule,
  registerWasmModuleProvider,
} from '../../src/platform/wasm-loader.js';

function makePtrKernel(
  mem: WebAssembly.Memory,
  fn: (x: number) => number
): (inPtr: number, outPtr: number, n: number) => void {
  return (inPtr, outPtr, n) => {
    const input = new Float64Array(mem.buffer, inPtr, n);
    const output = new Float64Array(mem.buffer, outPtr, n);
    for (let i = 0; i < n; i++) output[i] = fn(input[i]!);
  };
}

function makeMockWasm(initialPages = 1): {
  memory: WebAssembly.Memory;
  mod: Record<string, unknown>;
} {
  const memory = new WebAssembly.Memory({ initial: initialPages });
  const mod: Record<string, unknown> = {
    memory,
    array_abs_ptr: makePtrKernel(memory, Math.abs),
    array_sin_ptr: makePtrKernel(memory, Math.sin),
    array_cos_ptr: makePtrKernel(memory, Math.cos),
    array_exp_ptr: makePtrKernel(memory, Math.exp),
    array_log1p_ptr: makePtrKernel(memory, Math.log1p),
    array_tanh_ptr: makePtrKernel(memory, Math.tanh),
  };
  return { memory, mod };
}

class LoaderWithGetModule extends WasmModuleLoader<Record<string, unknown>> {
  public constructor() {
    super();
  }
  protected isModule(exports: object): exports is Record<string, unknown> {
    return typeof exports === 'object' && exports !== null;
  }
  protected async getDefaultWasmPath(): Promise<string> {
    return 'unused.wasm';
  }
  public setModule(mod: Record<string, unknown> | null): void {
    this.wasmModule = mod;
  }
  public getModule(): Record<string, unknown> | null {
    return this.wasmModule;
  }
}

class LoaderFieldOnly extends WasmModuleLoader<Record<string, unknown>> {
  public constructor() {
    super();
  }
  protected isModule(exports: object): exports is Record<string, unknown> {
    return typeof exports === 'object' && exports !== null;
  }
  protected async getDefaultWasmPath(): Promise<string> {
    return 'unused.wasm';
  }
  public setModule(mod: Record<string, unknown> | null): void {
    this.wasmModule = mod;
  }
}

describe('wasm-elementwise and active loader registry in core/platform', () => {
  let cleanups: Array<() => void> = [];

  beforeEach(() => {
    resetElementwiseScratch();
    setDeterministic(false);
    cleanups = [];
  });

  afterEach(() => {
    for (let i = cleanups.length - 1; i >= 0; i--) cleanups[i]!();
    cleanups = [];
    resetElementwiseScratch();
    setDeterministic(false);
  });

  it('exports the canonical 18 elementwise ops and 1024 threshold', () => {
    expect(WASM_ELEMENTWISE_THRESHOLD).toBe(1024);
    expect(WASM_ELEMENTWISE_OPS).toEqual([
      'abs',
      'sin',
      'cos',
      'tan',
      'exp',
      'log',
      'atan',
      'sinh',
      'tanh',
      'atanh',
      'expm1',
      'log1p',
      'log2',
      'log10',
      'sec',
      'csc',
      'cot',
      'erfc',
    ]);
  });

  it('returns null when no WASM module is loaded, below threshold, or policy blocks', () => {
    const xs = new Float64Array(WASM_ELEMENTWISE_THRESHOLD).fill(-2.5);
    expect(elementwiseUnaryDispatch('abs', xs)).toBeNull();
    expect(elementwiseChainDispatch(['abs'], xs)).toBeNull();

    const { mod } = makeMockWasm();
    cleanups.push(registerWasmModuleProvider(() => mod));

    // Below threshold
    const small = new Float64Array(WASM_ELEMENTWISE_THRESHOLD - 1).fill(-1.5);
    expect(elementwiseUnaryDispatch('abs', small)).toBeNull();
    expect(elementwiseChainDispatch(['abs'], small)).toBeNull();

    // Empty chain
    expect(elementwiseChainDispatch([], xs)).toBeNull();

    // Policy blocks exp (not listed in WASM_DISPATCH_POLICY) and sin at 65536
    expect(elementwiseUnaryDispatch('exp', xs)).toBeNull();
    expect(elementwiseUnaryDispatch('sin', new Float64Array(65536).fill(0.5))).toBeNull();

    // Deterministic mode blocks non-abs kernels and chains while keeping abs allowed
    setDeterministic(true);
    expect(elementwiseUnaryDispatch('abs', xs)).not.toBeNull();
    expect(elementwiseUnaryDispatch('log1p', xs)).toBeNull();
    expect(elementwiseChainDispatch(['abs'], xs)).toBeNull();
  });

  it('dispatches unary ops, grows memory as needed, does not mutate input, and resets on memory change', () => {
    const { mod: mod1 } = makeMockWasm(1);
    let currentMod: Record<string, unknown> | null = mod1;
    cleanups.push(registerWasmModuleProvider(() => currentMod));

    // Size 8192 forces mem.grow() beyond 1 page (64 KiB) since 2 * 8192 * 8 = 128 KiB.
    const n = 8192;
    const xs = new Float64Array(n);
    for (let i = 0; i < n; i++) xs[i] = (i % 2 === 0 ? -1 : 1) * (i * 0.25);
    const snapshot = new Float64Array(xs);

    const out = elementwiseUnaryDispatch('abs', xs);
    expect(out).not.toBeNull();
    expect(out!.length).toBe(n);
    for (let i = 0; i < n; i += 257) expect(out![i]).toBe(Math.abs(xs[i]!));
    expect(xs).toEqual(snapshot);

    // Explicit reset on same memory still works cleanly.
    resetElementwiseScratch();
    const out2 = elementwiseUnaryDispatch('abs', xs.subarray(0, 1024));
    expect(out2).not.toBeNull();
    expect(out2![1]).toBe(Math.abs(xs[1]!));

    // Switching to a brand-new WebAssembly.Memory automatically resets scratchBase without resetElementwiseScratch().
    const { mod: mod2 } = makeMockWasm(1);
    currentMod = mod2;
    const out3 = elementwiseUnaryDispatch('abs', xs.subarray(0, 1024));
    expect(out3).not.toBeNull();
    expect(out3![3]).toBe(Math.abs(xs[3]!));
  });

  it('dispatches fused multi-op chains for odd and even chain lengths without mutating input', () => {
    const { mod } = makeMockWasm(2);
    cleanups.push(registerWasmModuleProvider(() => mod));

    const n = 1024;
    const xs = new Float64Array(n);
    for (let i = 0; i < n; i++) xs[i] = ((i % 50) - 25) * 0.02;
    const snapshot = new Float64Array(xs);

    const chains: WasmElementwiseOp[][] = [
      ['sin'],
      ['sin', 'exp'],
      ['sin', 'exp', 'tanh'],
      ['abs', 'log1p', 'cos', 'tanh'],
    ];
    const refs: Record<string, (x: number) => number> = {
      abs: Math.abs,
      sin: Math.sin,
      cos: Math.cos,
      exp: Math.exp,
      log1p: Math.log1p,
      tanh: Math.tanh,
    };

    for (const chain of chains) {
      const got = elementwiseChainDispatch(chain, xs);
      expect(got, chain.join('->')).not.toBeNull();
      const want = new Float64Array(xs);
      for (const op of chain) {
        const f = refs[op]!;
        for (let i = 0; i < n; i++) want[i] = f(want[i]!);
      }
      for (let i = 0; i < n; i += 64) {
        expect(got![i]).toBeCloseTo(want[i]!, 14);
      }
    }
    expect(xs).toEqual(snapshot);
  });

  it('returns null (never throws) on missing kernel, invalid memory, or throwing kernel', () => {
    const xs = new Float64Array(WASM_ELEMENTWISE_THRESHOLD).fill(0.5);
    const memory = new WebAssembly.Memory({ initial: 1 });
    const badMemoryMod: Record<string, unknown> = {
      memory: { buffer: new ArrayBuffer(64) },
      array_abs_ptr: () => {},
    };
    const restore1 = registerWasmModuleProvider(() => badMemoryMod);
    expect(elementwiseUnaryDispatch('abs', xs)).toBeNull();
    expect(elementwiseChainDispatch(['abs'], xs)).toBeNull();
    restore1();

    const missingKernelMod: Record<string, unknown> = {
      memory,
      array_abs_ptr: makePtrKernel(memory, Math.abs),
    };
    const restore2 = registerWasmModuleProvider(() => missingKernelMod);
    const restorePolicy = overrideWasmPolicy({ '*': { min: 0 } });
    expect(elementwiseUnaryDispatch('tan', xs)).toBeNull();
    expect(elementwiseChainDispatch(['abs', 'tan'], xs)).toBeNull();
    restorePolicy();
    restore2();

    const throwingMod: Record<string, unknown> = {
      memory,
      array_abs_ptr: () => {
        throw new Error('boom');
      },
    };
    const restore3 = registerWasmModuleProvider(() => throwingMod);
    expect(elementwiseUnaryDispatch('abs', xs)).toBeNull();
    expect(elementwiseChainDispatch(['abs'], xs)).toBeNull();
    restore3();
  });

  it('auto-registers WasmModuleLoader subclasses and honors getModule() monkey-patching', () => {
    const loader = new LoaderWithGetModule();
    cleanups.push(() => loader.setModule(null));

    expect(getLoadedWasmModule()).toBeNull();

    const { mod } = makeMockWasm(1);
    loader.setModule(mod);
    expect(getLoadedWasmModule()).toBe(mod);

    // Simulate wasm-spy.ts countExportCalls monkey-patching loader.getModule directly.
    let calls = 0;
    const origGetModule = loader.getModule.bind(loader);
    const wrappedMod: Record<string, unknown> = {
      ...mod,
      array_abs_ptr: (inPtr: number, outPtr: number, n: number) => {
        calls++;
        (mod.array_abs_ptr as (a: number, b: number, c: number) => void)(inPtr, outPtr, n);
      },
    };
    loader.getModule = () => wrappedMod;
    try {
      const out = elementwiseUnaryDispatch('abs', new Float64Array(1024).fill(-3));
      expect(out).not.toBeNull();
      expect(out![0]).toBe(3);
      expect(calls).toBe(1);
    } finally {
      loader.getModule = origGetModule;
    }

    // Throwing getModule() never throws out of getLoadedWasmModule().
    loader.getModule = () => {
      throw new Error('loader failure');
    };
    try {
      expect(getLoadedWasmModule()).toBeNull();
    } finally {
      loader.getModule = origGetModule;
    }

    loader.setModule(null);
    expect(getLoadedWasmModule()).toBeNull();
  });

  it('supports WasmModuleLoader subclasses without getModule() and provider override nesting', () => {
    const fieldLoader = new LoaderFieldOnly();
    cleanups.push(() => fieldLoader.setModule(null));

    const { mod: modA } = makeMockWasm(1);
    const { mod: modB } = makeMockWasm(1);
    fieldLoader.setModule(modA);
    expect(getLoadedWasmModule()).toBe(modA);

    const restoreOuter = registerWasmModuleProvider(() => modB);
    expect(getLoadedWasmModule()).toBe(modB);

    const restoreThrow = registerWasmModuleProvider(() => {
      throw new Error('provider failure');
    });
    expect(getLoadedWasmModule()).toBeNull();
    restoreThrow();

    expect(getLoadedWasmModule()).toBe(modB);

    const restoreNull = registerWasmModuleProvider(null);
    expect(getLoadedWasmModule()).toBe(modA);
    restoreNull();

    expect(getLoadedWasmModule()).toBe(modB);
    restoreOuter();

    expect(getLoadedWasmModule()).toBe(modA);
    fieldLoader.setModule(null);
    expect(getLoadedWasmModule()).toBeNull();
  });
});
