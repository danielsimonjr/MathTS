/**
 * WASM Matrix Backend (AssemblyScript)
 *
 * Implements MatrixBackend using the AssemblyScript-compiled WebAssembly
 * module (`dist/wasm/mathts-as.wasm`, ~65 KB). Falls back to JSBackend when
 * the WASM module is unavailable or for small matrices.
 *
 * ABI:
 *   The AS module exports a managed runtime (`__new` / `__pin` / `__unpin` /
 *   `__collect`) and its matrix/array functions accept managed `Float64Array`
 *   *header* pointers — NOT raw flat-memory pointers. A typed-array header is
 *   a 12-byte block at some offset that stores (buffer, buffer, byteLength).
 *
 *   To call e.g. `matrix_add(a, b, result)` from JS, we have to:
 *     1. `__new(byteLength, 1)` — allocate the data buffer (id=1 = ArrayBuffer)
 *     2. `__pin(buffer)`         — pin so it survives GC while building header
 *     3. `__new(12, 5)`          — allocate the Float64Array header (id=5)
 *     4. Write [buffer, buffer, byteLength] into the header
 *     5. Copy caller data into the buffer
 *     6. `__unpin(buffer)`       — the header now owns the buffer reference
 *
 *   The legacy artifact had no managed runtime and used a completely
 *   different ABI (camelCase exports, flat-memory raw pointers). It was
 *   retired in Phase 7b; the AssemblyScript binary is now the only WASM
 *   backend.
 *
 * Naming map (legacy backend ↔ AssemblyScript) — kept for historical reference:
 *
 *   Op                  Legacy (camelCase, flat ptrs)      AS (snake_case, header refs)
 *   ------------------  ---------------------------------  -------------------------------
 *   add                 add(aPtr,bPtr,n,resPtr)            matrix_add(a,b,result)
 *   subtract            subtract(aPtr,bPtr,n,resPtr)       matrix_sub(a,b,result)
 *   multiplyElementwise simdMulF64(aPtr,bPtr,resPtr,n)     matrix_mul_elementwise(a,b,result)
 *   divideElementwise   (none)                              matrix_div_elementwise(a,b,result)
 *   scale               simdScaleF64(aPtr,s,resPtr,n)      matrix_scale(a,scalar,result)
 *   abs                 simdAbsF64(aPtr,resPtr,n)          array_abs(a,result)
 *   negate              simdScaleF64(aPtr,-1,resPtr,n)     matrix_neg(a,result)
 *   multiply            multiplyDense(a,r,c,b,r,c,res)     matrix_multiply(a,aRows,aCols,b,bCols,result)
 *   transpose           transpose(a,r,c,res)               matrix_transpose(a,rows,cols,result)
 *   sum                 simdSumF64(aPtr,n)                 array_sum(a)
 *   norm                simdNormF64(aPtr,n)                array_norm(a)
 *   dot                 dotProduct(aPtr,bPtr,n)            array_dot(a,b)
 *
 *   AssemblyScript also exports LU / QR / Cholesky / inverse / determinant
 *   (see assembly/src/matrix-kernels/decomposition.ts); the methods below dispatch
 *   to them when present and fall back to the in-process JS implementation
 *   otherwise.
 *
 * @packageDocumentation
 */

import type { MatrixBackend, BackendType } from '../Backend.js';
import { DenseMatrix, denseContiguousData } from '../../types/DenseMatrix.js';
import { jsBackend } from '../JSBackend.js';
import {
  UNIT_LO,
  SQUARED,
  entryRange,
  ldexp,
  withPow2Scale,
  notSquareError,
  guardWasmAborts,
  importModule,
} from '@danielsimonjr/mathts-core/internal';
import { scaleDense } from '../../operations/common.js';
import { detectWasmFeatures, type WasmFeatures } from './detect.js';
import { getConfig } from '../config.js';
import { registerMatrixWasmModuleProvider } from './spmv-wasm.js';

/** The message of the `Error` that an abort of the binary gives through this backend. */
const AS_ABORT_TEXT = 'AS WASM abort';

/**
 * A pivot is zero when it is at most this multiple of its cancellation sum (see
 * {@link cancellationSum}). The AssemblyScript kernels use the same constant
 * (`PIVOT_REL_TOL` in `assembly/src/matrix-kernels/decomposition.ts`).
 */
const PIVOT_REL_TOL = 1e-14;

/**
 * 2^-500. A Householder column whose largest entry is below it has squares that can underflow
 * (they do below about 2.2e-162), so its norm is taken from the entries divided by that
 * largest entry. An ordinary column keeps the plain sum of squares, so its bits do not change.
 * Same value as `TINY_COLUMN` in `assembly/src/matrix-kernels/decomposition.ts`.
 */
const TINY_COLUMN = 2 ** -500;

/**
 * 2^500. A column whose largest finite entry is above it has squares that can overflow (they do
 * above about 1.34e154), so its norm is taken the same way. Same value as `HUGE_COLUMN` in
 * `assembly/src/matrix-kernels/decomposition.ts`.
 */
const HUGE_COLUMN = 2 ** 500;

/**
 * The cancellation sum `S = sum_{j<k} |L[row][j]| * |U[j][k]|` of the pivot candidate of step `k`
 * in row `row`. `data` is the in-place LU storage (row-major, n x n): row `row` holds the
 * multipliers in columns before `k`, and column `k` of the rows before `k` holds U. The
 * candidate `a_pk - sum_{j<k} l_pj * u_jk` has a rounding error of about `eps * S`, so it is zero
 * when it is at most `PIVOT_REL_TOL * S`. At step 0 the sum is empty and only an exact 0 is
 * zero. Every term scales exactly with a power of 2 of the matrix, so the verdict does not
 * depend on the unit (#1172). The sum runs in ascending j, as in the AssemblyScript kernels.
 */
function cancellationSum(data: Float64Array, n: number, row: number, k: number): number {
  let s = 0.0;
  for (let j = 0; j < k; j++) s += Math.abs(data[row * n + j]) * Math.abs(data[j * n + k]);
  return s;
}

/**
 * Whether the pivot candidate of magnitude `pivot` (step `k`, row `row` of `data`) is zero by the
 * rule of {@link cancellationSum}. An infinite pivot is not zero: no rounding error hides it, and
 * its cancellation sum is Infinity, so the plain test `Infinity <= 1e-14 * Infinity` would call it
 * zero. A NaN pivot is not zero (it propagates). Twin of `pivotIsZero` in the AssemblyScript
 * kernels.
 */
function pivotIsZero(
  data: Float64Array,
  n: number,
  row: number,
  k: number,
  pivot: number
): boolean {
  return pivot !== Infinity && pivot <= PIVOT_REL_TOL * cancellationSum(data, n, row, k);
}

/** Diagonal product with its binary exponent kept out of the floating-point multiplication. */
function scaledPivotProduct(lu: Float64Array, n: number): number {
  let mantissa = 1;
  let exponent = 0;
  for (let i = 0; i < n; i++) {
    const pivot = lu[i * (n + 1)];
    if (pivot === 0 || !Number.isFinite(pivot)) {
      mantissa *= pivot;
      continue;
    }
    const power = Math.min(1023, Math.floor(Math.log2(Math.abs(pivot))));
    mantissa *= pivot / 2 ** power;
    exponent += power;
    if (Math.abs(mantissa) >= 2) {
      mantissa *= 0.5;
      exponent++;
    } else if (Math.abs(mantissa) < 1 && mantissa !== 0) {
      mantissa *= 2;
      exponent--;
    }
  }
  if (mantissa === 0 || !Number.isFinite(mantissa)) return mantissa;
  if (exponent < -1075) return mantissa < 0 ? -0 : 0;
  if (exponent < -1022) return mantissa * 2 ** (exponent + 1022) * 2 ** -1022;
  return mantissa * 2 ** exponent;
}

/**
 * Subset of the AssemblyScript module surface this backend uses.
 *
 * The AS module exports ~250 functions total; we only declare the ones the
 * matrix backend actually calls. Anything else lives behind a cast at the
 * call site, but the typed surface here keeps the hot paths honest.
 */
type AsModule = {
  // Managed runtime
  __new: (size: number, id: number) => number;
  __pin: (ptr: number) => number;
  __unpin: (ptr: number) => void;
  __collect: () => void;

  // Linear memory (used to set up typed-array views)
  memory: WebAssembly.Memory;

  // matmul — the only element-count-gated op that takes the WASM path (SIMD f64x2, ikj,
  // pointer ABI; raw data pointers, not headers). 9–12× JS at 256²+. The element-wise /
  // transpose / reduction kernels (matrix_add/sub/mul/div/scale/neg/transpose, array_*) were
  // retired 2026-07-02 — they were memory-bound and lost 4–6× to JS; those decls are gone.
  matrix_multiply_simd_ptr: (
    aPtr: number,
    aRows: number,
    aCols: number,
    bPtr: number,
    bCols: number,
    resultPtr: number
  ) => void;

  // Dense decompositions — see assembly/src/matrix-kernels/decomposition.ts. Used by this backend's
  // lu/qr/cholesky/inverse/determinant methods (probed at call time; JS fallback when absent).
  matrix_lu_decompose?: (
    aHdr: number,
    n: number,
    lOutHdr: number,
    uOutHdr: number,
    permOutHdr: number
  ) => number;
  matrix_qr_decompose?: (
    aHdr: number,
    m: number,
    n: number,
    qOutHdr: number,
    rOutHdr: number,
    vWorkHdr?: number
  ) => number;
  matrix_cholesky?: (aHdr: number, n: number, lOutHdr: number) => number;
  matrix_inverse?: (aHdr: number, n: number, resultHdr: number, workHdr: number) => number;
  matrix_determinant?: (aHdr: number, n: number, workHdr: number) => number;
};

import {
  AS_F64_ALIGN_SHIFT,
  AS_I32_ALIGN_SHIFT,
  AS_ID_FLOAT64_ARRAY,
  AS_ID_INT32_ARRAY,
  allocAsTypedView,
} from './as-typed-array.js';

/**
 * AssemblyScript-managed Float64Array allocation handle.
 *   - `headerPtr` is what AS exports take.
 *   - `bufferPtr` is the data block.
 *   - `view` is a JS Float64Array over that block (re-bound on each
 *     `acquire()` so it stays valid across `memory.grow()`).
 */
interface AsFloat64Allocation {
  headerPtr: number;
  bufferPtr: number;
  view: Float64Array;
  length: number;
}

/**
 * Per-module allocation cache.
 *
 * Why this is needed: the AS module ships with `--runtime stub`, which is
 * a bump allocator with NO free / NO GC (`__pin`/`__unpin`/`__collect` are
 * no-ops at the WASM level — see `assembly/build/mathts.wat`). Naive
 * allocate-per-call leaks linearly and OOMs after a few thousand iterations.
 *
 * The cache pools handles by `length`. A simple LRU-ish "in-use list"
 * lets multiple buffers of the same size coexist (e.g. for a 3-operand
 * matrix op we hold A, B, and Result simultaneously). On `releaseAll`
 * the buffers go back to the free list without being freed.
 *
 * Net effect: total allocator growth is bounded by `max_size × max_concurrent`
 * across the backend's lifetime — typically just a few MB.
 */
class AsAllocCache {
  private free = new Map<number, AsFloat64Allocation[]>();

  /** Acquire (allocate or reuse) a Float64Array of the requested length. */
  acquire(module: AsModule, length: number): AsFloat64Allocation {
    const pool = this.free.get(length);
    if (pool && pool.length > 0) {
      const alloc = pool.pop()!;
      // memory.buffer may have detached after a foreign `memory.grow()`;
      // re-bind the view so the JS-side reference is current.
      alloc.view = new Float64Array(module.memory.buffer, alloc.bufferPtr, length);
      return alloc;
    }
    return this.allocate(module, length);
  }

  /** Return an allocation to the pool (no free; just marks it reusable). */
  release(alloc: AsFloat64Allocation): void {
    let pool = this.free.get(alloc.length);
    if (!pool) {
      pool = [];
      this.free.set(alloc.length, pool);
    }
    pool.push(alloc);
  }

  private allocate(module: AsModule, length: number): AsFloat64Allocation {
    return allocHeader(module, length, {
      shift: AS_F64_ALIGN_SHIFT,
      typeId: AS_ID_FLOAT64_ARRAY,
      Ctor: Float64Array,
    });
  }
}

const MAX_AS_BYTE_LENGTH = 0x7fffffff;
// AssemblyScript's wasm32 __new caps a single object at 1 GiB minus the
// 4-byte block and 16-byte object headers (std/assembly/rt/common.ts).
const MAX_AS_SCRATCH_BYTES = (1 << 30) - 20;

function allocHeader<T extends Float64Array | Int32Array>(
  module: AsModule,
  length: number,
  opts: { shift: number; typeId: number; Ctor: new (b: ArrayBuffer, o: number, l: number) => T }
): { headerPtr: number; bufferPtr: number; view: T; length: number } {
  const elementBytes = 1 << opts.shift;
  const byteLength = length * elementBytes;
  if (!Number.isInteger(length) || length < 0 || byteLength > MAX_AS_BYTE_LENGTH) {
    throw new RangeError(
      `allocHeader: buffer length ${length} (${byteLength} bytes) exceeds WASM32 limit`
    );
  }
  const { headerPtr, bufferPtr, view } = allocAsTypedView(
    module,
    byteLength,
    length,
    opts.typeId,
    opts.Ctor
  );
  return { headerPtr, bufferPtr, view, length };
}

/** Copy JS data into an existing allocation's view. */
function writeAsFloat64Array(
  cache: AsAllocCache,
  module: AsModule,
  data: Float64Array
): AsFloat64Allocation {
  const alloc = cache.acquire(module, data.length);
  alloc.view.set(data);
  return alloc;
}

/** Allocate without copy. */
function allocAsFloat64Array(
  cache: AsAllocCache,
  module: AsModule,
  length: number
): AsFloat64Allocation {
  return cache.acquire(module, length);
}

/** Read back into a fresh JS Float64Array (copy out before pool reuse). */
function readAsFloat64Array(module: AsModule, alloc: AsFloat64Allocation): Float64Array {
  const view = new Float64Array(module.memory.buffer, alloc.bufferPtr, alloc.length);
  return new Float64Array(view);
}

/**
 * AS-managed Int32Array allocation handle. Same shape as the Float64
 * variant — see `AsFloat64Allocation` above for the rationale.
 *
 * Used by the decomposition kernels (`matrix_lu_decompose` returns the
 * row permutation as an Int32Array). The pool is much simpler than the
 * Float64 case because permutation buffers are tiny (length == n) and
 * allocated at most once per call.
 */
interface AsInt32Allocation {
  headerPtr: number;
  bufferPtr: number;
  view: Int32Array;
  length: number;
}

/**
 * Allocate (and pin) a fresh AS-managed Int32Array. No pooling: the
 * decomposition path holds at most one Int32 buffer in flight per call
 * and each is sized by `n` (a small integer), so the cost is negligible
 * compared to the Float64 buffers that the AS-runtime stub allocator
 * already retains for the duration of the process.
 */
function allocAsInt32Array(module: AsModule, length: number): AsInt32Allocation {
  return allocHeader(module, length, {
    shift: AS_I32_ALIGN_SHIFT,
    typeId: AS_ID_INT32_ARRAY,
    Ctor: Int32Array,
  });
}

/** Copy the AS-managed Int32 buffer into a fresh JS Int32Array. */
function readAsInt32Array(module: AsModule, alloc: AsInt32Allocation): Int32Array {
  const view = new Int32Array(module.memory.buffer, alloc.bufferPtr, alloc.length);
  return new Int32Array(view);
}

/**
 * Release the Int32 allocation. With `--runtime stub` this is a no-op
 * at the WASM level (the AS bump allocator never frees), but we still
 * call `__unpin` for API hygiene — if a future build switches to a
 * real GC runtime this becomes correctness-relevant.
 */
/**
 * Reuse pool for Int32 buffers (the LU row permutation), like `AsAllocCache` for f64.
 * Allocating a fresh one per call leaked about 650 bytes per LU call, because the stub
 * runtime never frees and `__unpin` does nothing under it.
 */
class AsInt32Cache {
  private free = new Map<number, AsInt32Allocation[]>();

  acquire(module: AsModule, length: number): AsInt32Allocation {
    const alloc = this.free.get(length)?.pop();
    if (alloc) {
      alloc.view = new Int32Array(module.memory.buffer, alloc.bufferPtr, length);
      return alloc;
    }
    return allocAsInt32Array(module, length);
  }

  release(alloc: AsInt32Allocation): void {
    const pool = this.free.get(alloc.length);
    if (pool) pool.push(alloc);
    else this.free.set(alloc.length, [alloc]);
  }
}

/**
 * WASM Backend configuration
 */
export interface WASMBackendConfig {
  /**
   * Retained for API stability. Direct `multiply` uses the shared flop gate
   * (`backends.wasm.operationThresholds.multiply`, rows(A)·cols(A)·cols(B)),
   * the same gate as `BackendManager.multiply` (#2677).
   */
  minElements?: number;
  /** Path to WASM file (defaults to the packaged AS artifact, `dist/wasm/mathts-as.wasm`) */
  wasmPath?: string;
  /** Enable SIMD code paths if the AS module exposes them (currently a no-op
   * — AS export surface does not include `simd*` ops; kept for API stability). */
  useSIMD?: boolean;
}

/**
 * Default WASM backend configuration
 */
const DEFAULT_CONFIG: Required<WASMBackendConfig> = {
  minElements: 100,
  wasmPath: '',
  useSIMD: true,
};

/**
 * WASM Backend for matrix operations (AssemblyScript path).
 *
 * This is the sole WASM backend after Phase 7b retired the legacy path; it
 * reports `type: 'wasm'` and is registered by `register-backends.ts`.
 */
export class WASMBackend implements MatrixBackend {
  readonly type: BackendType = 'wasm';

  private config: Required<WASMBackendConfig>;
  private wasmModule: AsModule | null = null;
  private features: WasmFeatures | null = null;
  private initPromise: Promise<void> | null = null;
  /** Pooled allocations — see `AsAllocCache` for rationale. */
  private allocCache = new AsAllocCache();
  private int32Cache = new AsInt32Cache();
  /** Persistent grow-only flat scratch buffer for pointer-ABI kernels (e.g. matmul). */
  private flatScratchPtr = 0;
  private flatScratchCap = 0;

  private ensureFlatScratch(mod: AsModule, needBytes: number): number {
    if (
      this.flatScratchPtr !== 0 &&
      needBytes <= this.flatScratchCap &&
      this.flatScratchPtr + needBytes <= mod.memory.buffer.byteLength
    ) {
      return this.flatScratchPtr;
    }
    const doubled = this.flatScratchCap * 2;
    const cap = Math.max(needBytes, doubled <= MAX_AS_SCRATCH_BYTES ? doubled : 0, 4096);
    const ptr = mod.__new(cap, 1) >>> 0;
    mod.__pin(ptr);
    if (this.flatScratchPtr) mod.__unpin(this.flatScratchPtr);
    this.flatScratchPtr = ptr;
    this.flatScratchCap = cap;
    return ptr;
  }

  constructor(config: WASMBackendConfig = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  isAvailable(): boolean {
    return typeof WebAssembly !== 'undefined';
  }

  /** Ready once the AssemblyScript module is loaded; a failed load leaves it `null`. */
  isReady(): boolean {
    return !!this.wasmModule;
  }

  async initialize(): Promise<void> {
    if (this.wasmModule) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = this.doInitialize();
    return this.initPromise;
  }

  private async doInitialize(): Promise<void> {
    if (!this.isAvailable()) {
      throw new Error('WebAssembly is not available in this environment');
    }

    this.features = await detectWasmFeatures();

    try {
      // Each backend instance loads its own AssemblyScript module.
      const path = this.config.wasmPath || (await this.resolveAsWasmPath());
      const loaded = await this.loadAsModule(path);

      if (
        typeof loaded.__new !== 'function' ||
        typeof loaded.matrix_multiply_simd_ptr !== 'function'
      ) {
        console.warn(
          'WASMBackend: loaded module is not the AssemblyScript artifact; falling back to JS. ' +
            'Pass an explicit wasmPath (the AS binary, mathts-as.wasm).'
        );
        this.wasmModule = null;
        return;
      }
      this.wasmModule = loaded;
      registerMatrixWasmModuleProvider(() => this.wasmModule as Record<string, unknown> | null);
    } catch (error) {
      console.warn('Failed to load AssemblyScript WASM module, falling back to JS:', error);
      this.wasmModule = null;
    }
  }

  /**
   * Resolve the path to the AssemblyScript artifact (`dist/wasm/mathts-as.wasm`).
   */
  private async resolveAsWasmPath(): Promise<string> {
    const isNode = typeof process !== 'undefined' && process.versions?.node !== undefined;
    const { resolvePackagedWasm, defaultWasmLocation } = await import('./resolve.js');
    if (isNode) {
      // Preferred: package-relative artifact (dist/wasm/), robust across
      // monorepo-source and published layouts.
      const found = await resolvePackagedWasm(import.meta.url, 'mathts-as.wasm');
      if (found) return found;
      // No packaged copy anywhere up-tree: return the canonical expected
      // location so the missing-binary warning is actionable (run the build).
      return defaultWasmLocation(import.meta.url, 'mathts-as.wasm');
    }
    return defaultWasmLocation(import.meta.url, 'mathts-as.wasm', { browser: true });
  }

  /**
   * Compile + instantiate the AssemblyScript WASM artifact. Each
   * WASMBackend instance owns its own instance — this is intentional so
   * tests and multiple backend instances can coexist in the same process.
   */
  private async loadAsModule(path: string): Promise<AsModule> {
    // The binary has no import (#1019): an abort traps, and `guardWasmAborts` turns the trap into
    // the `Error` that the `env.abort` of this loader threw (`AS_ABORT_TEXT`). Its `cause` holds
    // the message and the position of the abort.
    const imports: WebAssembly.Imports = {};

    const isNode = typeof process !== 'undefined' && process.versions?.node !== undefined;
    const { loadWasmManifest, verifyWasmIntegrity } = await import('./integrity.js');
    let instance: WebAssembly.Instance;
    if (isNode) {
      const fs = (await importModule('node:fs')) as typeof import('node:fs');
      const { promisify } = (await importModule('node:util')) as typeof import('node:util');
      const readFile = promisify(fs.readFile);
      const buffer = await readFile(path);
      // SHA-384 integrity check against sibling wasm-manifest.json.
      // Throws on tamper; warns and continues when manifest is absent.
      await verifyWasmIntegrity(buffer, path);
      const module = await WebAssembly.compile(buffer);
      instance = await WebAssembly.instantiate(module, imports);
    } else {
      // Browser: streaming compile only when no manifest is present;
      // otherwise materialize so we can verify the bytes before compile.
      const manifest = await loadWasmManifest(path);
      if (!manifest && typeof WebAssembly.instantiateStreaming === 'function') {
        const result = await WebAssembly.instantiateStreaming(fetch(path), imports);
        instance = result.instance;
      } else {
        const response = await fetch(path);
        const buffer = await response.arrayBuffer();
        await verifyWasmIntegrity(buffer, path, { manifest });
        const module = await WebAssembly.compile(buffer);
        instance = await WebAssembly.instantiate(module, imports);
      }
    }
    return guardWasmAborts(instance.exports, AS_ABORT_TEXT) as AsModule;
  }

  getFeatures(): WasmFeatures | null {
    return this.features;
  }

  // =========================================================================
  // Element-wise Operations
  // =========================================================================

  // Element-wise ops run on JS. The AS element-wise kernels (matrix_add/sub/mul/div/scale/neg,
  // array_abs) were measured 4–6× SLOWER than JS (memory-bound + copy/alloc overhead —
  // tools/benchmark/backend-audit) and retired from WASM (only matmul uses the AS kernels). These delegate to `jsBackend`; the dead WASM branches were removed 2026-07-02.
  add(a: DenseMatrix, b: DenseMatrix): DenseMatrix {
    return jsBackend.add(a, b);
  }

  subtract(a: DenseMatrix, b: DenseMatrix): DenseMatrix {
    return jsBackend.subtract(a, b);
  }

  multiplyElementwise(a: DenseMatrix, b: DenseMatrix): DenseMatrix {
    return jsBackend.multiplyElementwise(a, b);
  }

  divideElementwise(a: DenseMatrix, b: DenseMatrix): DenseMatrix {
    return jsBackend.divideElementwise(a, b);
  }

  scale(a: DenseMatrix, scalar: number): DenseMatrix {
    return jsBackend.scale(a, scalar);
  }

  abs(a: DenseMatrix): DenseMatrix {
    return jsBackend.abs(a);
  }

  negate(a: DenseMatrix): DenseMatrix {
    return jsBackend.negate(a);
  }

  // =========================================================================
  // Matrix Operations
  // =========================================================================

  multiply(a: DenseMatrix, b: DenseMatrix): DenseMatrix {
    if (a.cols !== b.rows) {
      throw new Error(`Cannot multiply ${a.rows}×${a.cols} matrix with ${b.rows}×${b.cols} matrix`);
    }
    // Same metric and threshold as BackendManager.multiply: flops = rows(A)·cols(A)·cols(B)
    // against the live backends.wasm.operationThresholds.multiply (13,824 by default), or the
    // WASM element threshold when that table omits it, as the manager does (#2677).
    // matmul is the one op where the SIMD kernel wins (9–12×); opt into WASM explicitly.
    const { wasm } = getConfig().backends;
    const outElems = a.rows * b.cols;
    // Align using number arithmetic. Signed bitwise alignment can wrap the
    // combined input sizes before the single-allocation limit is checked.
    const bOff = Math.ceil((a.rows * a.cols * 8) / 16) * 16;
    const cOff = bOff + Math.ceil((b.rows * b.cols * 8) / 16) * 16;
    const totalBytes = cOff + outElems * 8;
    if (
      !this.isReady() ||
      a.rows * a.cols * b.cols < (wasm.operationThresholds?.multiply ?? wasm.threshold) ||
      totalBytes > MAX_AS_SCRATCH_BYTES
    ) {
      return jsBackend.multiply(a, b);
    }

    const mod = this.wasmModule!;
    const aData = denseContiguousData(a);
    const bData = denseContiguousData(b);
    const base = this.ensureFlatScratch(mod, totalBytes);
    const aPtr = base;
    const bPtr = base + bOff;
    const cPtr = base + cOff;
    const buf = mod.memory.buffer;
    new Float64Array(buf, aPtr, aData.length).set(aData);
    new Float64Array(buf, bPtr, bData.length).set(bData);
    // Pointer-ABI cache-tiled 4x4 f64x2 SIMD GEMM; raw 16-byte-aligned linear memory pointers.
    mod.matrix_multiply_simd_ptr(aPtr, a.rows, a.cols, bPtr, b.cols, cPtr);
    const result = new Float64Array(outElems);
    result.set(new Float64Array(mod.memory.buffer, cPtr, outElems));
    return new DenseMatrix(a.rows, b.cols, result);
  }

  // transpose is memory-bound (like element-wise) — retired from WASM, runs on JS.
  transpose(a: DenseMatrix): DenseMatrix {
    return jsBackend.transpose(a);
  }

  // =========================================================================
  // Reduction Operations — memory-bound (single pass), retired from WASM → JS.
  // =========================================================================

  sum(a: DenseMatrix): number {
    return jsBackend.sum(a) as number;
  }

  sumAxis(a: DenseMatrix, axis: 0 | 1): DenseMatrix {
    return jsBackend.sumAxis(a, axis);
  }

  norm(a: DenseMatrix): number {
    return jsBackend.norm(a);
  }

  dot(a: DenseMatrix, b: DenseMatrix): number {
    return jsBackend.dot(a, b) as number;
  }

  // =========================================================================
  // LU / QR / Cholesky / Inverse / Determinant
  // -------------------------------------------------------------------------
  // AssemblyScript exports these (see
  // assembly/src/matrix-kernels/decomposition.ts). Each method dispatches to
  // the AS export when the loaded module exposes it; otherwise it falls
  // back to the in-process JS implementation that previously handled
  // every call. The probe is per-call (not per-instance) so older AS
  // binaries that predate this addition keep working — they just hit
  // the JS path until the artifact is rebuilt.
  // =========================================================================

  /**
   * LU decomposition. A pivot is singular when it is at most `1e-14` times the cancellation sum
   * of its own computation (see {@link cancellationSum}); the verdict does not depend on the
   * unit of the matrix (#1172). A regular matrix is called singular only when a pivot lost 14
   * or more decimal digits to cancellation, as in `[[1, 1], [1, 1 + 1e-15]]`. A rank-deficient
   * matrix with an ill-conditioned leading block can pass: an LU pivot test does not reveal the
   * rank. A matrix whose largest entry is outside [2^-3, 2^400] runs scaled by an exact power of
   * 2, which keeps subnormal and huge entries accurate: L and the permutation are scale-free,
   * and U is scaled back (#1123).
   */
  async luDecomposition(a: DenseMatrix): Promise<{
    lu: DenseMatrix;
    perm: Int32Array;
    singular: boolean;
  }> {
    const n = a.rows;
    if (n !== a.cols) {
      throw notSquareError('LU decomposition requires a square matrix');
    }
    return withPow2Scale(entryRange(a.toFloat64Array()), UNIT_LO, SQUARED, (e) => {
      if (e === 0) return this.luUnscaled(a);
      const r = this.luUnscaled(scaleDense(a, e));
      if (r.singular) return r;
      // lu holds L below the diagonal and U on and above it.
      const flat = r.lu.toFloat64Array().slice();
      for (let i = 0; i < n; i++)
        for (let j = i; j < n; j++) flat[i * n + j] = ldexp(flat[i * n + j], -e);
      return { lu: new DenseMatrix(n, n, flat), perm: r.perm, singular: false };
    });
  }

  private luUnscaled(a: DenseMatrix): {
    lu: DenseMatrix;
    perm: Int32Array;
    singular: boolean;
  } {
    const n = a.rows;
    const mod = this.wasmModule;
    if (!mod || typeof mod.matrix_lu_decompose !== 'function') {
      return this.luDecompositionJS(a);
    }

    const aAlloc = writeAsFloat64Array(this.allocCache, mod, a.toFloat64Array());
    const lAlloc = allocAsFloat64Array(this.allocCache, mod, n * n);
    const uAlloc = allocAsFloat64Array(this.allocCache, mod, n * n);
    const permAlloc = this.int32Cache.acquire(mod, n);
    try {
      const status = mod.matrix_lu_decompose!(
        aAlloc.headerPtr,
        n,
        lAlloc.headerPtr,
        uAlloc.headerPtr,
        permAlloc.headerPtr
      );
      if (status !== 0) {
        // Singular — match the JS contract: return zeros with singular=true.
        return {
          lu: DenseMatrix.zeros(n, n),
          perm: readAsInt32Array(mod, permAlloc),
          singular: true,
        };
      }
      // Reconstruct the combined LU storage the JS contract returns: the L
      // factor below the diagonal, U on/above. Start from a single copy of U
      // and overlay only the strictly-lower triangle from L's linear-memory view.
      const combined = readAsFloat64Array(mod, uAlloc);
      const lView = new Float64Array(mod.memory.buffer, lAlloc.bufferPtr, n * n);
      for (let i = 1; i < n; i++) {
        const rowOff = i * n;
        for (let j = 0; j < i; j++) {
          combined[rowOff + j] = lView[rowOff + j]!;
        }
      }
      const perm = readAsInt32Array(mod, permAlloc);
      return { lu: new DenseMatrix(n, n, combined), perm, singular: false };
    } finally {
      this.allocCache.release(aAlloc);
      this.allocCache.release(lAlloc);
      this.allocCache.release(uAlloc);
      this.int32Cache.release(permAlloc);
    }
  }

  /**
   * LU decomposition on the JS path. Each of the n pivots has the cancellation rule, as in the
   * AssemblyScript kernels `matrix_lu_decompose` and `matrix_inverse`.
   */
  private luDecompositionJS(a: DenseMatrix): {
    lu: DenseMatrix;
    perm: Int32Array;
    singular: boolean;
  } {
    const r = this.luEliminateJS(a);
    const n = a.rows;
    // The elimination tests the pivots 0 to n-2. A last pivot of 0 gave `singular: false`
    // and an inverse of NaN entries.
    if (!r.singular && n > 0) {
      const data = r.lu.toFloat64Array();
      const last = n - 1;
      if (pivotIsZero(data, n, last, last, Math.abs(data[last * n + last]))) {
        return { lu: r.lu, perm: r.perm, singular: true };
      }
    }
    return r;
  }

  /**
   * Gaussian elimination with partial pivoting. It tests the pivots 0 to n-2 only, as the
   * AssemblyScript kernel `matrix_determinant` does; `determinantJS` multiplies the last
   * pivot in without a test, so the determinant of a rank-deficient matrix is a rounding
   * residue, as in LAPACK. The test of a pivot is the cancellation rule of {@link cancellationSum}.
   */
  private luEliminateJS(a: DenseMatrix): {
    lu: DenseMatrix;
    perm: Int32Array;
    singular: boolean;
  } {
    const n = a.rows;
    if (n !== a.cols) {
      throw notSquareError('LU decomposition requires a square matrix');
    }

    const data = new Float64Array(a.toFloat64Array());
    const perm = new Int32Array(n);

    for (let i = 0; i < n; i++) perm[i] = i;

    for (let k = 0; k < n - 1; k++) {
      let maxVal = Math.abs(data[k * n + k]);
      let pivotRow = k;

      for (let i = k + 1; i < n; i++) {
        const val = Math.abs(data[i * n + k]);
        if (val > maxVal) {
          maxVal = val;
          pivotRow = i;
        }
      }

      if (pivotIsZero(data, n, pivotRow, k, maxVal)) {
        return { lu: new DenseMatrix(n, n, data), perm, singular: true };
      }

      if (pivotRow !== k) {
        for (let j = 0; j < n; j++) {
          const temp = data[k * n + j];
          data[k * n + j] = data[pivotRow * n + j];
          data[pivotRow * n + j] = temp;
        }
        const temp = perm[k];
        perm[k] = perm[pivotRow];
        perm[pivotRow] = temp;
      }

      const pivot = data[k * n + k];
      for (let i = k + 1; i < n; i++) {
        const factor = data[i * n + k] / pivot;
        data[i * n + k] = factor;
        for (let j = k + 1; j < n; j++) {
          data[i * n + j] -= factor * data[k * n + j];
        }
      }
    }

    return { lu: new DenseMatrix(n, n, data), perm, singular: false };
  }

  /**
   * QR decomposition. A Householder step skips a column only when its sub-column is exactly
   * zero; a column whose largest entry is below 2^-500 takes its norm from the entries divided
   * by that entry, because the squares underflow (#1172). The Householder steps square the
   * entries, so a matrix whose largest entry is outside [2^-3, 2^400] runs scaled by an exact
   * power of 2. Q is scale-free; R is scaled back (#1123). The `q` result holds Q transposed:
   * `A = qᵀ r`.
   */
  async qrDecomposition(a: DenseMatrix): Promise<{ q: DenseMatrix; r: DenseMatrix }> {
    return withPow2Scale(entryRange(a.toFloat64Array()), UNIT_LO, SQUARED, (e) => {
      if (e === 0) return this.qrUnscaled(a);
      const res = this.qrUnscaled(scaleDense(a, e));
      return { q: res.q, r: scaleDense(res.r, -e) };
    });
  }

  private qrUnscaled(a: DenseMatrix): { q: DenseMatrix; r: DenseMatrix } {
    const m = a.rows;
    const n = a.cols;
    const mod = this.wasmModule;
    // AS Householder QR assumes m >= n; fall back to JS for wide matrices
    // (the JS path handles both shapes correctly).
    if (!mod || typeof mod.matrix_qr_decompose !== 'function' || m < n) {
      return this.qrDecompositionJS(a);
    }

    const aAlloc = writeAsFloat64Array(this.allocCache, mod, a.toFloat64Array());
    const qAlloc = allocAsFloat64Array(this.allocCache, mod, m * m);
    const rAlloc = allocAsFloat64Array(this.allocCache, mod, m * n);
    // Householder scratch: without it the kernel allocates m values per call, which the
    // stub runtime never frees.
    const vAlloc = allocAsFloat64Array(this.allocCache, mod, m);
    try {
      mod.matrix_qr_decompose!(
        aAlloc.headerPtr,
        m,
        n,
        qAlloc.headerPtr,
        rAlloc.headerPtr,
        vAlloc.headerPtr
      );
      const qFlat = readAsFloat64Array(mod, qAlloc);
      const rFlat = readAsFloat64Array(mod, rAlloc);
      return {
        q: new DenseMatrix(m, m, qFlat),
        r: new DenseMatrix(m, n, rFlat),
      };
    } finally {
      this.allocCache.release(aAlloc);
      this.allocCache.release(qAlloc);
      this.allocCache.release(rAlloc);
      this.allocCache.release(vAlloc);
    }
  }

  private qrDecompositionJS(a: DenseMatrix): { q: DenseMatrix; r: DenseMatrix } {
    const m = a.rows;
    const n = a.cols;
    const aData = a.toFloat64Array();
    const r = new Float64Array(m * n);
    const q = new Float64Array(m * m);

    for (let i = 0; i < m * n; i++) r[i] = aData[i];
    for (let i = 0; i < m; i++) {
      for (let j = 0; j < m; j++) q[i * m + j] = i === j ? 1.0 : 0.0;
    }

    const minDim = Math.min(m, n);

    for (let k = 0; k < minDim; k++) {
      let norm = 0.0;
      let amax = 0.0;
      for (let i = k; i < m; i++) {
        const val = r[i * n + k];
        norm += val * val;
        const av = Math.abs(val);
        if (av > amax) amax = av;
      }

      // Skip a column only when it is exactly zero. An absolute floor left a non-zero entry
      // below the diagonal of R, and the squares of an entry under 2.2e-162 underflow, so
      // `norm === 0` is not an exact-zero test (#1172). A NaN column is not skipped.
      if (amax === 0.0 && norm === 0.0) continue;
      if (amax < TINY_COLUMN || (amax > HUGE_COLUMN && amax !== Infinity)) {
        let scaled = 0.0;
        for (let i = k; i < m; i++) {
          const t = r[i * n + k] / amax;
          scaled += t * t;
        }
        norm = amax * Math.sqrt(scaled);
      } else {
        norm = Math.sqrt(norm);
      }

      const sign = r[k * n + k] >= 0.0 ? 1.0 : -1.0;
      const u1 = r[k * n + k] + sign * norm;

      const v = new Float64Array(m - k);
      v[0] = 1.0;
      for (let i = 1; i < m - k; i++) v[i] = r[(k + i) * n + k] / u1;

      let vDotV = 0.0;
      for (let i = 0; i < m - k; i++) vDotV += v[i] * v[i];
      const tau = 2.0 / vDotV;

      for (let j = k; j < n; j++) {
        let vDotCol = 0.0;
        for (let i = 0; i < m - k; i++) vDotCol += v[i] * r[(k + i) * n + j];
        const factor = tau * vDotCol;
        for (let i = 0; i < m - k; i++) r[(k + i) * n + j] -= factor * v[i];
      }

      for (let j = 0; j < m; j++) {
        let vDotCol = 0.0;
        for (let i = 0; i < m - k; i++) vDotCol += v[i] * q[(k + i) * m + j];
        const factor = tau * vDotCol;
        for (let i = 0; i < m - k; i++) q[(k + i) * m + j] -= factor * v[i];
      }

      // The reflection leaves a rounding residue below the diagonal of column k: R is upper
      // trapezoidal, so set it to exact zero, as the AssemblyScript kernel does.
      for (let i = k + 1; i < m; i++) r[i * n + k] = 0.0;
    }

    return {
      q: new DenseMatrix(m, m, q),
      r: new DenseMatrix(m, n, r),
    };
  }

  /** Inverse. A matrix outside [2^-3, 2^400] runs scaled; inv(2^e A) = 2^-e inv(A) (#1123). */
  async inverse(a: DenseMatrix): Promise<{ inverse: DenseMatrix; singular: boolean }> {
    const n = a.rows;
    if (n !== a.cols) {
      throw notSquareError('Matrix inverse requires a square matrix');
    }
    return withPow2Scale(entryRange(a.toFloat64Array()), UNIT_LO, SQUARED, (e) => {
      if (e === 0) return this.inverseUnscaled(a);
      const r = this.inverseUnscaled(scaleDense(a, e));
      return r.singular ? r : { inverse: scaleDense(r.inverse, e), singular: false };
    });
  }

  private inverseUnscaled(a: DenseMatrix): { inverse: DenseMatrix; singular: boolean } {
    const n = a.rows;
    const mod = this.wasmModule;
    if (!mod || typeof mod.matrix_inverse !== 'function') {
      return this.inverseJS(a);
    }

    const aAlloc = writeAsFloat64Array(this.allocCache, mod, a.toFloat64Array());
    const resultAlloc = allocAsFloat64Array(this.allocCache, mod, n * n);
    // n*n for the LU factors plus n for the row permutation, so the kernel allocates
    // nothing (the stub runtime never frees).
    const workAlloc = allocAsFloat64Array(this.allocCache, mod, n * n + n);
    try {
      const status = mod.matrix_inverse!(
        aAlloc.headerPtr,
        n,
        resultAlloc.headerPtr,
        workAlloc.headerPtr
      );
      if (status !== 0) {
        return { inverse: DenseMatrix.zeros(n, n), singular: true };
      }
      const result = readAsFloat64Array(mod, resultAlloc);
      return { inverse: new DenseMatrix(n, n, result), singular: false };
    } finally {
      this.allocCache.release(aAlloc);
      this.allocCache.release(resultAlloc);
      this.allocCache.release(workAlloc);
    }
  }

  private inverseJS(a: DenseMatrix): { inverse: DenseMatrix; singular: boolean } {
    const n = a.rows;
    const { lu, perm, singular } = this.luDecompositionJS(a);

    if (singular) {
      return { inverse: DenseMatrix.zeros(n, n), singular: true };
    }

    const luData = lu.toFloat64Array();
    const result = new Float64Array(n * n);
    const b = new Float64Array(n);
    const x = new Float64Array(n);

    for (let col = 0; col < n; col++) {
      for (let i = 0; i < n; i++) b[i] = i === col ? 1.0 : 0.0;

      for (let i = 0; i < n; i++) {
        let sum = b[perm[i]];
        for (let j = 0; j < i; j++) sum -= luData[i * n + j] * x[j];
        x[i] = sum;
      }

      for (let i = n - 1; i >= 0; i--) {
        let sum = x[i];
        for (let j = i + 1; j < n; j++) sum -= luData[i * n + j] * x[j];
        x[i] = sum / luData[i * n + i];
      }

      for (let i = 0; i < n; i++) result[i * n + col] = x[i];
    }

    return { inverse: new DenseMatrix(n, n, result), singular: false };
  }

  async determinantWasm(a: DenseMatrix): Promise<number> {
    const n = a.rows;
    if (n !== a.cols) {
      throw notSquareError('Determinant requires a square matrix');
    }
    const mod = this.wasmModule;
    if (!mod || typeof mod.matrix_determinant !== 'function') {
      return this.determinantJS(a);
    }

    const aAlloc = writeAsFloat64Array(this.allocCache, mod, a.toFloat64Array());
    const workAlloc = allocAsFloat64Array(this.allocCache, mod, n * n);
    try {
      return mod.matrix_determinant!(aAlloc.headerPtr, n, workAlloc.headerPtr);
    } finally {
      this.allocCache.release(aAlloc);
      this.allocCache.release(workAlloc);
    }
  }

  private determinantJS(a: DenseMatrix): number {
    const n = a.rows;
    const { lu, perm, singular } = this.luEliminateJS(a);

    if (singular) return 0.0;

    const det = scaledPivotProduct(lu.toFloat64Array(), n);

    // Permutation parity via cycle decomposition: sign(P) = (-1)^(n - cycles).
    // Counting positions where perm[i] !== i is only correct when every cycle
    // is a 2-cycle; a 3-cycle has three non-fixed-points (even) but odd parity.
    const visited = new Uint8Array(n);
    let cycles = 0;
    for (let i = 0; i < n; i++) {
      if (visited[i]) continue;
      cycles++;
      let j = i;
      while (!visited[j]) {
        visited[j] = 1;
        j = perm[j];
      }
    }
    return (n - cycles) % 2 === 0 ? det : -det;
  }

  async choleskyDecomposition(a: DenseMatrix): Promise<{
    l: DenseMatrix;
    positiveDefinite: boolean;
  }> {
    const n = a.rows;
    if (n !== a.cols) {
      throw notSquareError('Cholesky decomposition requires a square matrix');
    }
    const mod = this.wasmModule;
    if (!mod || typeof mod.matrix_cholesky !== 'function') {
      return this.choleskyDecompositionJS(a);
    }

    const aAlloc = writeAsFloat64Array(this.allocCache, mod, a.toFloat64Array());
    const lAlloc = allocAsFloat64Array(this.allocCache, mod, n * n);
    try {
      const status = mod.matrix_cholesky!(aAlloc.headerPtr, n, lAlloc.headerPtr);
      if (status !== 0) {
        return { l: DenseMatrix.zeros(n, n), positiveDefinite: false };
      }
      const result = readAsFloat64Array(mod, lAlloc);
      return { l: new DenseMatrix(n, n, result), positiveDefinite: true };
    } finally {
      this.allocCache.release(aAlloc);
      this.allocCache.release(lAlloc);
    }
  }

  private choleskyDecompositionJS(a: DenseMatrix): {
    l: DenseMatrix;
    positiveDefinite: boolean;
  } {
    const n = a.rows;
    if (n !== a.cols) {
      throw notSquareError('Cholesky decomposition requires a square matrix');
    }

    const aData = a.toFloat64Array();
    const l = new Float64Array(n * n);

    for (let i = 0; i < n; i++) {
      for (let j = 0; j <= i; j++) {
        let sum = aData[i * n + j];

        for (let k = 0; k < j; k++) {
          sum -= l[i * n + k] * l[j * n + k];
        }

        if (i === j) {
          if (sum <= 0.0) {
            return { l: DenseMatrix.zeros(n, n), positiveDefinite: false };
          }
          l[i * n + j] = Math.sqrt(sum);
        } else {
          l[i * n + j] = sum / l[j * n + j];
        }
      }
    }

    return { l: new DenseMatrix(n, n, l), positiveDefinite: true };
  }

  /**
   * Update configuration
   */
  updateConfig(config: Partial<WASMBackendConfig>): void {
    this.config = { ...this.config, ...config };
  }

  /**
   * Get current configuration
   */
  getConfig(): Required<WASMBackendConfig> {
    return { ...this.config };
  }
}

/**
 * Global WASM backend instance (AssemblyScript path)
 */
export const wasmBackend = new WASMBackend();

/**
 * Create a WASM backend (AssemblyScript path) with custom configuration
 */
export function createWASMBackend(config?: WASMBackendConfig): WASMBackend {
  return new WASMBackend(config);
}
