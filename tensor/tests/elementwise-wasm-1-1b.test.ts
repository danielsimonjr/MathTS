/**
 * Routing, policy-band, guard, and TS-vs-WASM numerical equivalence tests for
 * Wave 1.1b (#1803): contiguous `'float64'` `Tensor` elementwise unary ops
 * (`abs`, `log10`, `log1p`, `sin`, `cos`, `atanh`, `log`, `sec` and
 * `Tensor.map(Math.*)`) routed through `@danielsimonjr/mathts-core/internal`'s
 * `wasmPolicyAllows` + `elementwiseUnaryDispatch` inside current
 * `WASM_DISPATCH_POLICY` bands only.
 */

import { readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it, expect, beforeAll, afterEach } from 'vitest';
import { Complex, setDeterministic } from '@danielsimonjr/mathts-core';
import {
  DETERMINISTIC_WASM,
  WASM_ABORT_TEXT,
  getLoadedWasmModule,
  guardWasmAborts,
  overrideWasmPolicy,
  registerWasmModuleProvider,
  resetElementwiseScratch,
  verifyWasmIntegrity,
  wasmDispatchPolicy,
} from '@danielsimonjr/mathts-core/internal';
import { backendManager } from '@danielsimonjr/mathts-matrix';
import {
  Tensor,
  bool,
  complex128,
  complex64,
  float16,
  float32,
  idx,
  int16,
  int32,
  int64,
  int8,
  slice,
  uint32,
  uint8,
} from '../src/index.js';
import {
  TENSOR_WASM_UNARY_OPS,
  secScalar,
  type TensorWasmUnaryOp,
} from '../src/elementwise-wasm.js';

const THIS_DIR = dirname(fileURLToPath(import.meta.url));
const AS_WASM_PATH = resolve(THIS_DIR, '../../matrix/dist/wasm/mathts-as.wasm');

type PtrKernel = (inPtr: number, outPtr: number, n: number) => void;

interface OpSpec {
  readonly op: TensorWasmUnaryOp;
  readonly kernel: string;
  readonly min: number;
  readonly max?: number;
  readonly deterministicAllowed: boolean;
  readonly invoke: (t: Tensor) => Tensor;
  readonly mathFn?: (x: number) => number;
  readonly jsRef: (x: number) => number;
  readonly sample: (i: number) => number;
  readonly specials: readonly number[];
}

const OP_SPECS: readonly OpSpec[] = [
  {
    op: 'abs',
    kernel: 'array_abs_ptr',
    min: 1024,
    deterministicAllowed: true,
    invoke: (t) => t.abs(),
    mathFn: Math.abs,
    jsRef: Math.abs,
    sample: (i) => ((i % 2001) - 1000) * 0.37,
    specials: [NaN, Infinity, -Infinity, -0, 0, -Number.MIN_VALUE, Number.MIN_VALUE, -1e300, 1e300],
  },
  {
    op: 'log10',
    kernel: 'array_log10_ptr',
    min: 1024,
    deterministicAllowed: false,
    invoke: (t) => t.log10(),
    mathFn: Math.log10,
    jsRef: Math.log10,
    sample: (i) => 0.01 + ((i % 500) + 1) * 0.23,
    specials: [NaN, Infinity, -Infinity, -0, 0, 1, 10, -1, 1e-12, 1e12],
  },
  {
    op: 'log1p',
    kernel: 'array_log1p_ptr',
    min: 1024,
    max: 16384,
    deterministicAllowed: false,
    invoke: (t) => t.log1p(),
    mathFn: Math.log1p,
    jsRef: Math.log1p,
    sample: (i) => -0.9 + ((i % 1000) / 1000) * 10,
    specials: [NaN, Infinity, -Infinity, -0, 0, -1, -2, 1e-12, -1e-12, 5.5],
  },
  {
    op: 'sin',
    kernel: 'array_sin_ptr',
    min: 16384,
    max: 65536,
    deterministicAllowed: false,
    invoke: (t) => t.sin(),
    mathFn: Math.sin,
    jsRef: Math.sin,
    sample: (i) => ((i % 4096) - 2048) * 0.01,
    specials: [NaN, Infinity, -Infinity, -0, 0, Math.PI / 2, -Math.PI / 2, 1.25],
  },
  {
    op: 'cos',
    kernel: 'array_cos_ptr',
    min: 16384,
    deterministicAllowed: false,
    invoke: (t) => t.cos(),
    mathFn: Math.cos,
    jsRef: Math.cos,
    sample: (i) => ((i % 4096) - 2048) * 0.01,
    specials: [NaN, Infinity, -Infinity, -0, 0, Math.PI, -Math.PI, 0.75],
  },
  {
    op: 'atanh',
    kernel: 'array_atanh_ptr',
    min: 16384,
    deterministicAllowed: false,
    invoke: (t) => t.atanh(),
    mathFn: Math.atanh,
    jsRef: Math.atanh,
    sample: (i) => (((i % 1999) - 999) / 1000) * 0.99,
    specials: [NaN, Infinity, -Infinity, -0, 0, 1, -1, 2, -2, 0.5, -0.5],
  },
  {
    op: 'log',
    kernel: 'array_log_ptr',
    min: 16384,
    deterministicAllowed: false,
    invoke: (t) => t.log(),
    mathFn: Math.log,
    jsRef: Math.log,
    sample: (i) => 0.01 + ((i % 500) + 1) * 0.19,
    specials: [NaN, Infinity, -Infinity, -0, 0, 1, Math.E, -1, 1e-12, 1e12],
  },
  {
    op: 'sec',
    kernel: 'array_sec_ptr',
    min: 16384,
    max: 1048576,
    deterministicAllowed: false,
    invoke: (t) => t.sec(),
    jsRef: secScalar,
    sample: (i) => (((i % 2001) - 1000) / 1000) * 1.2,
    specials: [NaN, Infinity, -Infinity, -0, 0, 0.5, -0.5, 1.1, -1.1],
  },
];

function buildTensor(spec: OpSpec, n: number): Tensor {
  const data = new Float64Array(n);
  const specialCount = Math.min(spec.specials.length, n);
  for (let i = 0; i < specialCount; i++) {
    data[i] = spec.specials[i]!;
  }
  for (let i = specialCount; i < n; i++) {
    data[i] = spec.sample(i);
  }
  return new Tensor([n], data);
}

function jsReference(input: Float64Array, fn: (x: number) => number): Float64Array {
  const out = new Float64Array(input.length);
  for (let i = 0; i < input.length; i++) out[i] = fn(input[i]!);
  return out;
}

function assertBitIdentical(actual: Float64Array, expected: Float64Array, label: string): void {
  expect(actual.length, label).toBe(expected.length);
  for (let i = 0; i < actual.length; i++) {
    expect(
      Object.is(actual[i], expected[i]),
      `${label}[${i}]: got ${actual[i]}, expected ${expected[i]}`
    ).toBe(true);
  }
}

function assertEquivalent1e9(actual: Float64Array, expected: Float64Array, label: string): void {
  expect(actual.length, label).toBe(expected.length);
  for (let i = 0; i < actual.length; i++) {
    const g = actual[i]!;
    const r = expected[i]!;
    if (Number.isNaN(r)) {
      expect(Number.isNaN(g), `${label}[${i}] expected NaN, got ${g}`).toBe(true);
    } else if (!Number.isFinite(r)) {
      expect(g, `${label}[${i}]`).toBe(r);
    } else if (r === 0) {
      expect(Object.is(g, r), `${label}[${i}] zero sign: got ${g}, expected ${r}`).toBe(true);
    } else {
      expect(
        Math.abs(g - r),
        `${label}[${i}]: got ${g}, expected ${r}, diff=${Math.abs(g - r)}`
      ).toBeLessThanOrEqual(1e-9);
    }
  }
}

let realWasmExports: Record<string, unknown> | null = null;
let spiedWasmExports: Record<string, unknown> | null = null;
const callCounts: Record<string, number> = {};
let activeProviderCleanup: (() => void) | null = null;

function resetCounts(): void {
  for (const key of Object.keys(callCounts)) {
    callCounts[key] = 0;
  }
}

function installSpiedRealWasm(): void {
  if (activeProviderCleanup !== null) {
    activeProviderCleanup();
    activeProviderCleanup = null;
  }
  activeProviderCleanup = registerWasmModuleProvider(() => spiedWasmExports);
}

afterEach(() => {
  setDeterministic(false);
  resetCounts();
  if (activeProviderCleanup !== null) {
    activeProviderCleanup();
    activeProviderCleanup = null;
  }
});

describe('Tensor elementwise unary ops BEFORE WASM is loaded (lazy / never auto-loads)', () => {
  it('never loads WASM before loadWasm() and produces exact JS results inside every band', () => {
    expect(getLoadedWasmModule()).toBeNull();

    for (const spec of OP_SPECS) {
      const t = buildTensor(spec, spec.min);
      const expected = jsReference(t.data, spec.jsRef);
      const res = spec.invoke(t);
      expect(res.dtype).toBe('float64');
      expect(res.shape).toEqual([spec.min]);
      assertBitIdentical(res.data, expected, `pre-load ${spec.op}`);
      if (spec.mathFn !== undefined) {
        const mapped = t.map(spec.mathFn);
        assertBitIdentical(mapped.data, expected, `pre-load map(${spec.op})`);
      }
      expect(getLoadedWasmModule()).toBeNull();
    }
  });

  it('does not auto-load core elementwise WASM registry even after backendManager.initialize()', async () => {
    await backendManager.initialize();
    expect(getLoadedWasmModule()).toBeNull();

    const t = buildTensor(OP_SPECS[0]!, 2048);
    const res = t.abs();
    assertBitIdentical(res.data, jsReference(t.data, Math.abs), 'post-backendManager abs');
    expect(getLoadedWasmModule()).toBeNull();
  });
});

describe('Tensor elementwise unary ops WITH real compiled AssemblyScript mathts-as.wasm', () => {
  beforeAll(async () => {
    const buffer = await readFile(AS_WASM_PATH);
    await verifyWasmIntegrity(buffer, AS_WASM_PATH);
    const compiled = await WebAssembly.compile(buffer);
    const instance = await WebAssembly.instantiate(compiled, {});
    const guarded = guardWasmAborts(instance.exports as Record<string, unknown>, WASM_ABORT_TEXT);
    realWasmExports = guarded;

    const wrapped: Record<string, unknown> = { ...guarded };
    for (const key of Object.keys(guarded)) {
      if (key.startsWith('array_') && key.endsWith('_ptr') && typeof guarded[key] === 'function') {
        const orig = guarded[key] as PtrKernel;
        callCounts[key] = 0;
        wrapped[key] = (inPtr: number, outPtr: number, n: number): void => {
          callCounts[key] = (callCounts[key] ?? 0) + 1;
          orig(inPtr, outPtr, n);
        };
      }
    }
    spiedWasmExports = wrapped;
    resetElementwiseScratch();
  });

  it('verifies policy bands match WASM_DISPATCH_POLICY without adding new keys', () => {
    const policy = wasmDispatchPolicy();
    expect(TENSOR_WASM_UNARY_OPS).toEqual([
      'abs',
      'log10',
      'log1p',
      'sin',
      'cos',
      'atanh',
      'log',
      'sec',
    ]);
    for (const spec of OP_SPECS) {
      expect(policy[spec.kernel]).toEqual(
        spec.max === undefined ? { min: spec.min } : { min: spec.min, max: spec.max }
      );
      expect(typeof realWasmExports?.[spec.kernel]).toBe('function');
    }
    expect([...DETERMINISTIC_WASM]).toEqual(['array_abs_ptr']);
  });

  describe('band boundary routing and TS-vs-WASM numerical equivalence (all 8 policy ops)', () => {
    for (const spec of OP_SPECS) {
      it(`${spec.op}: stays JS below ${spec.min}, calls ${spec.kernel} inside band${spec.max !== undefined ? `, and stays JS at/above ${spec.max}` : ''}`, () => {
        installSpiedRealWasm();

        // 1. Below band (min - 1) -> 0 WASM calls, exact JS result
        resetCounts();
        const below = buildTensor(spec, spec.min - 1);
        const belowSnapshot = below.data.slice();
        const belowExpected = jsReference(below.data, spec.jsRef);
        const belowRes = spec.invoke(below);
        expect(callCounts[spec.kernel]).toBe(0);
        assertBitIdentical(belowRes.data, belowExpected, `${spec.op} below`);
        assertBitIdentical(below.data, belowSnapshot, `${spec.op} input immutability`);

        // 2. At band min -> exactly 1 call to the named array_<op>_ptr, 0 to all other kernels
        resetCounts();
        const atMin = buildTensor(spec, spec.min);
        const atMinSnapshot = atMin.data.slice();
        const atMinExpected = jsReference(atMin.data, spec.jsRef);
        const atMinRes = spec.invoke(atMin);
        expect(callCounts[spec.kernel]).toBe(1);
        for (const other of OP_SPECS) {
          if (other.kernel !== spec.kernel) {
            expect(callCounts[other.kernel]).toBe(0);
          }
        }
        assertBitIdentical(atMin.data, atMinSnapshot, `${spec.op} input immutability (WASM)`);
        if (spec.op === 'abs') {
          assertBitIdentical(atMinRes.data, atMinExpected, 'abs WASM bit-identical');
        } else {
          assertEquivalent1e9(atMinRes.data, atMinExpected, `${spec.op} WASM at min`);
        }

        // 3. Inside band (min + 512) -> 1 call
        resetCounts();
        const inside = buildTensor(spec, spec.min + 512);
        const insideExpected = jsReference(inside.data, spec.jsRef);
        const insideRes = spec.invoke(inside);
        expect(callCounts[spec.kernel]).toBe(1);
        if (spec.op === 'abs') {
          assertBitIdentical(insideRes.data, insideExpected, 'abs WASM inside');
        } else {
          assertEquivalent1e9(insideRes.data, insideExpected, `${spec.op} WASM inside`);
        }

        // 4. Upper-bounded bands: max - 1 hits WASM (for <= 65536), max stays JS (0 calls)
        if (spec.max !== undefined) {
          if (spec.max <= 65536) {
            resetCounts();
            const atMaxMinus1 = buildTensor(spec, spec.max - 1);
            const atMaxMinus1Expected = jsReference(atMaxMinus1.data, spec.jsRef);
            const atMaxMinus1Res = spec.invoke(atMaxMinus1);
            expect(callCounts[spec.kernel]).toBe(1);
            assertEquivalent1e9(
              atMaxMinus1Res.data,
              atMaxMinus1Expected,
              `${spec.op} WASM at max - 1`
            );
          }

          resetCounts();
          const atMax = buildTensor(spec, spec.max);
          const atMaxRes = spec.invoke(atMax);
          expect(callCounts[spec.kernel]).toBe(0);
          expect(atMaxRes.shape).toEqual([spec.max]);
          // Spot-check special prefix and tail entries for exact JS equality
          for (let i = 0; i < Math.min(32, spec.max); i++) {
            expect(Object.is(atMaxRes.data[i], spec.jsRef(atMax.data[i]!))).toBe(true);
          }
          expect(
            Object.is(atMaxRes.data[spec.max - 1], spec.jsRef(atMax.data[spec.max - 1]!))
          ).toBe(true);
        }
      });
    }
  });

  describe('Tensor.map(Math.*) fast-path routing', () => {
    it('routes built-in Math.* callbacks through their policy bands and leaves non-policy/custom callbacks on JS', () => {
      installSpiedRealWasm();

      for (const spec of OP_SPECS) {
        if (spec.mathFn === undefined) continue;

        resetCounts();
        const below = buildTensor(spec, spec.min - 1);
        const belowRes = below.map(spec.mathFn);
        expect(callCounts[spec.kernel]).toBe(0);
        assertBitIdentical(
          belowRes.data,
          jsReference(below.data, spec.jsRef),
          `map below ${spec.op}`
        );

        resetCounts();
        const atMin = buildTensor(spec, spec.min);
        const atMinRes = atMin.map(spec.mathFn);
        expect(callCounts[spec.kernel]).toBe(1);
        if (spec.op === 'abs') {
          assertBitIdentical(atMinRes.data, jsReference(atMin.data, spec.jsRef), 'map(Math.abs)');
        } else {
          assertEquivalent1e9(
            atMinRes.data,
            jsReference(atMin.data, spec.jsRef),
            `map(Math.${spec.op})`
          );
        }
      }

      // Non-policy-banded Math.* ops stay JS (0 WASM calls) under default policy
      resetCounts();
      const t32k = new Tensor(
        [32768],
        Float64Array.from({ length: 32768 }, (_, i) => (i % 100) * 0.01)
      );
      const expRes = t32k.map(Math.exp);
      const tanRes = t32k.map(Math.tan);
      expect(callCounts.array_exp_ptr).toBe(0);
      expect(callCounts.array_tan_ptr).toBe(0);
      assertBitIdentical(expRes.data, jsReference(t32k.data, Math.exp), 'map(Math.exp) JS');
      assertBitIdentical(tanRes.data, jsReference(t32k.data, Math.tan), 'map(Math.tan) JS');

      // Custom user callback (even calling Math.sin internally) never hits WASM
      resetCounts();
      const custom = t32k.map((x) => Math.sin(x));
      expect(callCounts.array_sin_ptr).toBe(0);
      assertBitIdentical(custom.data, jsReference(t32k.data, Math.sin), 'custom map closure');
      const indexed = new Tensor([4], Float64Array.of(10, 20, 30, 40)).map(
        (x, idxVal) => x + idxVal
      );
      expect(Array.from(indexed.data)).toEqual([10, 21, 32, 43]);

      // Policy override enables an unlisted op through map(Math.exp)
      const restore = overrideWasmPolicy({ array_exp_ptr: { min: 1024 } });
      try {
        resetCounts();
        const expWasm = t32k.map(Math.exp);
        expect(callCounts.array_exp_ptr).toBe(1);
        assertEquivalent1e9(
          expWasm.data,
          jsReference(t32k.data, Math.exp),
          'override map(Math.exp)'
        );
      } finally {
        restore();
      }
    });
  });

  describe('deterministic mode guard (setDeterministic(true))', () => {
    it('makes 0 WASM calls for all 7 non-bit-identical ops while keeping bit-identical abs allowed', () => {
      installSpiedRealWasm();
      setDeterministic(true);

      for (const spec of OP_SPECS) {
        resetCounts();
        const t = buildTensor(spec, spec.min);
        const expected = jsReference(t.data, spec.jsRef);
        const res = spec.invoke(t);

        if (spec.deterministicAllowed) {
          expect(callCounts[spec.kernel], `${spec.op} deterministic`).toBe(1);
          assertBitIdentical(res.data, expected, `${spec.op} deterministic bit-identical`);
        } else {
          expect(callCounts[spec.kernel], `${spec.op} deterministic`).toBe(0);
          assertBitIdentical(res.data, expected, `${spec.op} deterministic JS fallback`);
        }

        if (spec.mathFn !== undefined) {
          resetCounts();
          const mapped = t.map(spec.mathFn);
          expect(callCounts[spec.kernel], `map(${spec.op}) deterministic`).toBe(
            spec.deterministicAllowed ? 1 : 0
          );
          assertBitIdentical(mapped.data, expected, `map(${spec.op}) deterministic`);
        }
      }

      // Turning deterministic mode back off resumes WASM dispatch
      setDeterministic(false);
      resetCounts();
      const tSin = buildTensor(
        OP_SPECS.find((s) => s.op === 'sin')!,
        16384
      );
      tSin.sin();
      expect(callCounts.array_sin_ptr).toBe(1);
    });
  });

  describe('non-float64 dtypes and strided / non-contiguous views stay on JS', () => {
    it('makes 0 WASM calls and returns exact JS results for float32, float16, int32, int8, int16, int64, uint8, uint32, bool, and complex dtypes', () => {
      installSpiedRealWasm();
      const n = 16384;

      // float32
      const f32Vals = Float32Array.from({ length: n }, (_, i) => ((i % 200) - 100) * 0.005);
      const tF32 = float32(f32Vals);
      resetCounts();
      const f32Abs = tF32.abs();
      const f32Sin = tF32.sin();
      const f32Cos = tF32.cos();
      const f32Sec = tF32.sec();
      const f32Map = tF32.map(Math.sin);
      expect(callCounts.array_abs_ptr).toBe(0);
      expect(callCounts.array_sin_ptr).toBe(0);
      expect(callCounts.array_cos_ptr).toBe(0);
      expect(callCounts.array_sec_ptr).toBe(0);
      expect(f32Abs.dtype).toBe('float32');
      expect(f32Sin.dtype).toBe('float32');
      expect(f32Cos.dtype).toBe('float32');
      expect(f32Sec.dtype).toBe('float32');
      expect(f32Map.dtype).toBe('float64');
      for (let i = 0; i < 64; i++) {
        expect(f32Abs.rawBuffer[i]).toBe(Math.fround(Math.abs(f32Vals[i]!)));
        expect(f32Sin.rawBuffer[i]).toBe(Math.fround(Math.sin(f32Vals[i]!)));
        expect(f32Cos.rawBuffer[i]).toBe(Math.fround(Math.cos(f32Vals[i]!)));
        expect(f32Sec.rawBuffer[i]).toBe(Math.fround(1 / Math.cos(f32Vals[i]!)));
        expect(f32Map.data[i]).toBe(Math.sin(f32Vals[i]!));
      }

      // float16
      const tF16 = float16([-2.5, -0.5, 0, 0.5, 2.5]);
      resetCounts();
      expect(tF16.abs().dtype).toBe('float16');
      expect(tF16.abs().toArray()).toEqual([2.5, 0.5, 0, 0.5, 2.5]);
      expect(tF16.sin().dtype).toBe('float16');
      expect(callCounts.array_abs_ptr).toBe(0);

      // int32 (size 16384 -> well inside all bands if it were float64)
      const i32Vals = Int32Array.from({ length: n }, (_, i) => (i % 20) - 10);
      const tI32 = int32(i32Vals);
      const tI32Pos = int32(Int32Array.from({ length: n }, (_, i) => (i % 50) + 1));
      resetCounts();
      const i32Abs = tI32.abs();
      const i32Log = tI32Pos.log();
      const i32Log10 = tI32Pos.log10();
      const i32Log1p = tI32Pos.log1p();
      const i32Map = tI32.map(Math.abs);
      expect(callCounts.array_abs_ptr).toBe(0);
      expect(callCounts.array_log_ptr).toBe(0);
      expect(callCounts.array_log10_ptr).toBe(0);
      expect(callCounts.array_log1p_ptr).toBe(0);
      expect(i32Abs.dtype).toBe('int32');
      expect(i32Log.dtype).toBe('float64');
      expect(i32Log10.dtype).toBe('float64');
      expect(i32Log1p.dtype).toBe('float64');
      for (let i = 0; i < 64; i++) {
        expect(i32Abs.rawBuffer[i]).toBe(Math.abs(i32Vals[i]!));
        expect(i32Log.data[i]).toBe(Math.log((i % 50) + 1));
        expect(i32Log10.data[i]).toBe(Math.log10((i % 50) + 1));
        expect(i32Log1p.data[i]).toBe(Math.log1p((i % 50) + 1));
        expect(i32Map.data[i]).toBe(Math.abs(i32Vals[i]!));
      }

      // Signed small/big ints, unsigned ints, bool
      expect(int8([-5, 0, 7]).abs().toArray()).toEqual([5, 0, 7]);
      expect(int16([-300, 12]).abs().toArray()).toEqual([300, 12]);
      expect(int64([-9007199254740993n, 0n, 42n]).abs().toArray()).toEqual([
        9007199254740993n,
        0n,
        42n,
      ]);
      expect(uint8([0, 5, 255]).abs().toArray()).toEqual([0, 5, 255]);
      expect(uint32([0, 100]).abs().toArray()).toEqual([0, 100]);
      expect(bool([true, false]).abs().toArray()).toEqual([true, false]);
      expect(bool([true, false]).sin().dtype).toBe('float64');

      // Complex dtypes: abs returns modulus in matching real precision; transcendentals throw TypeError
      const c64 = complex64([new Complex(3, 4), new Complex(0, -5)]);
      const c128 = complex128([new Complex(3, 4), new Complex(-6, 8)]);
      const c64Abs = c64.abs();
      const c128Abs = c128.abs();
      expect(c64Abs.dtype).toBe('float32');
      expect(c64Abs.toArray()).toEqual([5, 5]);
      expect(c128Abs.dtype).toBe('float64');
      expect(c128Abs.toArray()).toEqual([5, 10]);
      expect(() => c128.sin()).toThrow(TypeError);
      expect(() => c64.log()).toThrow(TypeError);
    });

    it('makes 0 WASM calls and returns exact JS results for transposed, offset, strided, and reversed float64 views', () => {
      installSpiedRealWasm();

      // 1. Transposed view [128, 128] (16,384 elements, inside all bands if contiguous)
      const matData = Float64Array.from({ length: 128 * 128 }, (_, i) => ((i % 200) - 100) * 0.008);
      const transposed = new Tensor([128, 128], matData).T;
      expect(transposed.isContiguous()).toBe(false);

      // 2. Offset slice (16,384 elements starting at offset 64)
      const bigParent = new Tensor(
        [40000],
        Float64Array.from({ length: 40000 }, (_, i) => ((i % 200) - 100) * 0.008)
      );
      const offsetView = slice(bigParent, [{ start: 64, stop: 64 + 16384 }]);
      expect(offsetView.isContiguous()).toBe(false);

      // 3. Strided view (step 2, 16,384 elements)
      const stridedView = slice(bigParent, [{ start: 0, stop: 32768, step: 2 }]);
      expect(stridedView.isContiguous()).toBe(false);

      // 4. Negative-step reversed view (16,384 elements)
      const revView = slice(
        new Tensor(
          [16384],
          Float64Array.from({ length: 16384 }, (_, i) => ((i % 200) - 100) * 0.008)
        ),
        [{ step: -1 }]
      );
      expect(revView.isContiguous()).toBe(false);

      for (const [name, view] of [
        ['transposed', transposed],
        ['offset', offsetView],
        ['strided', stridedView],
        ['reversed', revView],
      ] as const) {
        resetCounts();
        const absRes = view.abs();
        const sinRes = view.sin();
        const cosRes = view.cos();
        const mapSinRes = view.map(Math.sin);
        const mapAbsRes = view.map(Math.abs);

        expect(callCounts.array_abs_ptr, `${name} abs`).toBe(0);
        expect(callCounts.array_sin_ptr, `${name} sin`).toBe(0);
        expect(callCounts.array_cos_ptr, `${name} cos`).toBe(0);

        const dense = view.data;
        assertBitIdentical(absRes.data, jsReference(dense, Math.abs), `${name} abs`);
        assertBitIdentical(sinRes.data, jsReference(dense, Math.sin), `${name} sin`);
        assertBitIdentical(cosRes.data, jsReference(dense, Math.cos), `${name} cos`);
        assertBitIdentical(mapSinRes.data, jsReference(dense, Math.sin), `${name} map(Math.sin)`);
        assertBitIdentical(mapAbsRes.data, jsReference(dense, Math.abs), `${name} map(Math.abs)`);
      }
    });
  });

  describe('shapes, axisLabels, empty/scalar tensors, and null-dispatch fallback safety', () => {
    it('preserves high-rank shapes and axisLabels across both WASM and JS paths', () => {
      installSpiedRealWasm();
      const iA = idx(4, 'a');
      const iB = idx(8, 'b');
      const iC = idx(512, 'c');
      const data = Float64Array.from({ length: 4 * 8 * 512 }, (_, i) => (i % 100) * 0.01 - 0.5);
      const t = new Tensor([4, 8, 512], data, [iA, iB, iC]);

      resetCounts();
      const resSin = t.sin();
      expect(callCounts.array_sin_ptr).toBe(1);
      expect(resSin.shape).toEqual([4, 8, 512]);
      expect(resSin.axisLabels?.map((l) => l.name)).toEqual(['a', 'b', 'c']);

      resetCounts();
      const resAbs = t.abs();
      expect(callCounts.array_abs_ptr).toBe(1);
      expect(resAbs.shape).toEqual([4, 8, 512]);
      expect(resAbs.axisLabels?.map((l) => l.name)).toEqual(['a', 'b', 'c']);
    });

    it('handles empty and rank-0 scalar tensors cleanly with 0 WASM calls', () => {
      installSpiedRealWasm();
      resetCounts();

      const empty = Tensor.zeros([0, 4]);
      expect(empty.abs().shape).toEqual([0, 4]);
      expect(empty.sin().shape).toEqual([0, 4]);
      expect(empty.map(Math.abs).shape).toEqual([0, 4]);

      const scalar = new Tensor([], Float64Array.of(-2.5));
      expect(scalar.abs().item()).toBe(2.5);
      expect(scalar.cos().item()).toBe(Math.cos(-2.5));

      for (const spec of OP_SPECS) {
        expect(callCounts[spec.kernel]).toBe(0);
      }
    });

    it('falls back cleanly to exact JS when the registered WASM module is missing exports or throws', () => {
      const brokenMemory = new WebAssembly.Memory({ initial: 1 });
      const brokenMod: Record<string, unknown> = {
        memory: brokenMemory,
        // array_abs_ptr missing; array_sin_ptr throws
        array_sin_ptr: () => {
          throw new Error('simulated trap');
        },
      };
      activeProviderCleanup = registerWasmModuleProvider(() => brokenMod);

      const tAbs = buildTensor(OP_SPECS[0]!, 2048);
      assertBitIdentical(
        tAbs.abs().data,
        jsReference(tAbs.data, Math.abs),
        'missing export fallback'
      );

      const tSin = buildTensor(
        OP_SPECS.find((s) => s.op === 'sin')!,
        16384
      );
      assertBitIdentical(
        tSin.sin().data,
        jsReference(tSin.data, Math.sin),
        'throwing kernel fallback'
      );
      assertBitIdentical(
        tSin.map(Math.sin).data,
        jsReference(tSin.data, Math.sin),
        'throwing kernel map fallback'
      );
    });
  });
});
