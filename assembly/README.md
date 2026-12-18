# @danielsimonjr/mathts-wasm

High-performance WebAssembly module for MathTS, built with AssemblyScript.

## Features

- **SIMD Acceleration**: Utilizes WebAssembly SIMD for vectorized operations
- **Zero-Copy Operations**: Works directly on typed arrays for minimal overhead
- **Comprehensive Math**: Scalar, array, matrix, and complex number operations
- **Cross-Platform**: Works in browsers, Node.js, Deno, and edge runtimes

## Building

```bash
# Install dependencies
npm install

# Build debug WASM (with debugging info)
npm run asbuild:debug

# Build release WASM (optimized)
npm run asbuild:release

# Build both
npm run asbuild
```

## Usage

The published entry is AssemblyScript-generated glue in `build/mathts.js` (see
`package.json` `exports["."]`). Import named functions directly:

```typescript node
import { add_f64, sqrt_f64, sin_f64 } from '@danielsimonjr/mathts-wasm';

console.log(add_f64(2, 3)); // 5
console.log(sqrt_f64(16)); // 4
console.log(sin_f64(Math.PI / 2)); // 1
```

`matrix` and `functions` load the same binary as `mathts-as.wasm` via their own
loaders and SHA-384 verification (`core/src/platform/wasm-loader.ts`).

### Entry points

| Specifier                             | Kind   | Content                                                              |
| ------------------------------------- | ------ | -------------------------------------------------------------------- |
| `@danielsimonjr/mathts-wasm`          | module | The glue of the release build (`build/mathts.js`).                   |
| `@danielsimonjr/mathts-wasm/debug.js` | module | The glue of the debug build. It checks the input parameters (below). |
| `@danielsimonjr/mathts-wasm/wasm`     | file   | The release binary `mathts.wasm`. It has no import.                  |
| `@danielsimonjr/mathts-wasm/debug`    | file   | The debug binary `mathts-debug.wasm`. It has no import.              |

The two binaries need no host function, so any runtime can instantiate them with an empty import
object. Read the bytes of the file that the subpath names:

```typescript node
import { readFile } from 'node:fs/promises';

const bytes = await readFile(new URL(import.meta.resolve('@danielsimonjr/mathts-wasm/wasm')));
const { instance } = await WebAssembly.instantiate(bytes, {});
const add = instance.exports.add_f64 as (a: number, b: number) => number;
console.log(add(2, 3)); // 5
```

Node also loads a binary as a WebAssembly ES module: `await import('@danielsimonjr/mathts-wasm/wasm')`
returns its exports (pointer ABI, without the glue). Node 22.12 needs the flag
`--experimental-wasm-modules`; newer versions (measured on 22.23, 24.22 and 26.13) need none.
Bun has no loader for a WebAssembly module: `import()` of a binary subpath returns the file path
as `default`.

A binary has no `abort` import. An AssemblyScript abort (a failed assertion, or the
`RangeError` that a kernel throws above its order limit) stores its message, file, line and
column in globals and traps as `WebAssembly.RuntimeError` (message `unreachable` in V8). The glue
catches the trap and throws `Error('<message> in <file>:<line>:<column>')`, for example
`Index out of range in ~lib/typedarray.ts:1457:64`.

A host that calls a binary directly reads the record with these exports:

- `abort_take()` returns 1 when an abort is pending, and clears the flag. A trap that is not an
  abort (a memory access out of bounds) leaves the flag clear. Call it first, in the `catch` of
  every call into the binary (a runtime helper such as `__new` can abort too). An abort that the
  host does not read stays pending.
- `abort_message()` and `abort_file()` return pointers to AssemblyScript strings (UTF-16 text,
  the byte length is at pointer - 4).
- `abort_line()` and `abort_column()` return numbers.

`guardWasmAborts` of `@danielsimonjr/mathts-core/internal` does this for the loaders of `matrix`
and `functions`. Each loader throws the `Error` text that it threw when the binary had the
import (`WASM abort`, and `AS WASM abort` for `WASMBackend`). The `cause` of that `Error` is an
`Error` with the text `<message> in <file>:<line>:<column>`.

### Output parameters

The glue copies each typed-array argument into WebAssembly memory before the call. After the
call, it copies the arguments that the kernel writes back into your array: an output buffer, an
in-place buffer or a scratch buffer. It never writes an input argument back. A plain Array works
as an input and as an output.

```typescript node
import { matrix_multiply } from '@danielsimonjr/mathts-wasm';

const result = new Float64Array(4);
matrix_multiply(new Float64Array([1, 2, 3, 4]), 2, 2, new Float64Array([5, 6, 7, 8]), 2, result);
console.log(Array.from(result)); // [19, 22, 43, 50]
```

`scripts/patch-glue.mjs` holds the class of every parameter (`OUTPUT_PARAMS`: `in` or `out`) and
runs as a step of `gen:manifest`. The build fails when an export or a parameter is missing from
that list. The debug glue (`@danielsimonjr/mathts-wasm/debug.js`) throws `mathts glue: <export> wrote its input
parameter <param>` when a kernel writes a parameter that the list marks `in`.

The ESM glue reuses temporary WASM memory after a synchronous adapted call finishes copying
its results back to JavaScript. A live `Complex` handle keeps the heap intact. Calling the raw
`__new` or `__pin` exports disables automatic reuse until an explicit `heap_reset()`.
Only reset when all caller-owned pointers and `Complex` handles from that heap are finished.

### Dense decompositions (AS exports)

From `matrix-kernels/decomposition.ts` (used by matrix `WASMBackend` tests, not public
`lu()`/`qr()` in JS):

- `matrix_lu_decompose`, `matrix_qr_decompose`, `matrix_cholesky`,
  `matrix_inverse`, `matrix_determinant`

Call `heap_reset` after managed sequences when using bump-allocated scratch
(`heap.ts`). The **functions** WASM bridges call it after each managed call;
matrix does not — it pools buffers.

## Module Structure

```
assembly/
├── src/
│   ├── index.ts              # AS export surface
│   ├── matrix-kernels/decomposition.ts
│   ├── heap.ts
│   ├── array-kernels/
│   │   ├── elementwise.ts, poly.ts, signal.ts, sort.ts, tridiag.ts
│   │   ├── special.ts        # Re-exports the special function kernels
│   │   └── specfun/ # Log-gamma, Bessel, Airy, elliptic integrals and Carlson forms
│   ├── types/complex.ts
│   └── ops/                  # scalar, array, matrix, complex-ops, fft, …
├── build/                    # mathts.wasm, mathts.js, mathts.d.ts
├── tests/run.js              # debug wasm smoke tests
└── package.json
```

## Available Operations

### Scalar Operations

- Basic: `add_f64`, `sub_f64`, `mul_f64`, `div_f64`, `mod_f64`, `neg_f64`
- Power: `sqrt_f64`, `pow_f64`, `square_f64`, `cube_f64`, `cbrt_f64`
- Exp/Log: `exp_f64`, `log_f64`, `log10_f64`, `log2_f64`
- Trig: `sin_f64`, `cos_f64`, `tan_f64`, `asin_f64`, `acos_f64`, `atan_f64`
- Hyperbolic: `sinh_f64`, `cosh_f64`, `tanh_f64`, `asinh_f64`, `acosh_f64`, `atanh_f64`
- Rounding: `abs_f64`, `floor_f64`, `ceil_f64`, `round_f64`, `trunc_f64`

`round_f64` rounds a tie away from zero on the exact double: `round_f64(0.5)` is 1 and `round_f64(-2.5)` is -3. A zero input gives +0, and `round_f64(-0.4)` gives -0. NaN gives NaN, and an infinity gives itself. The kernel has no configuration and applies no tolerance. The `round` of `@danielsimonjr/mathts-functions` applies its `relTol` first: it reads `0.49999999999999994` as the tie 0.5 and gives 1, and `round_f64(0.49999999999999994)` gives 0. The WebAssembly instruction `nearest` rounds a tie to the even integer, and the kernel does not use it.

### Array Operations

- Reductions: `array_sum`, `array_product`, `array_mean`, `array_variance`, `array_min`, `array_max`
- Norms: `array_norm`, `array_norm_l1`, `array_norm_linf`
- Element-wise: `array_add`, `array_sub`, `array_mul`, `array_div`, `array_scale`
- BLAS-like: `array_dot`, `array_axpby`, `array_distance`

### Matrix Operations

- Creation: `matrix_zeros`, `matrix_ones`, `matrix_identity`, `matrix_diag`
- Arithmetic: `matrix_add`, `matrix_sub`, `matrix_scale`, `matrix_multiply`
- Properties: `matrix_trace`, `matrix_norm_frobenius`, `matrix_transpose`
- BLAS: `matrix_gemm`, `matrix_gemv`, `matrix_axpy`

### Complex Operations

- Arithmetic: `complex_add`, `complex_sub`, `complex_mul`, `complex_div`
- Functions: `complex_exp`, `complex_log`, `complex_sqrt`, `complex_pow`
- Trig: `complex_sin`, `complex_cos`, `complex_tan`, `complex_asin`, `complex_acos`
- Properties: `complex_abs`, `complex_arg`, `complex_conj`

## Performance Notes

1. **SIMD**: Enabled by default for vector operations
2. **Memory Layout**: Matrices use row-major order
3. **Complex Arrays**: Use interleaved storage `[re0, im0, re1, im1, ...]`

## Testing

```bash
npm run asbuild          # release + debug (npm test needs release for test:diff)
npm test                 # tests/run.js (debug wasm) + nine kernel tests + test:diff (release wasm)
```

## License

MIT
