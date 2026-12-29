# @danielsimonjr/mathts-wasm

## 0.6.3

### Patch Changes

- db33d88: Speed up workbook previews and saves, expression evaluation, numeric kernels and WebAssembly operations. Preserve saved edits, dependency values and numeric behavior when reusing cached results.

## 0.6.2

### Patch Changes

- 5bfdcc0: Correct the source reference for the JavaScript FFT implementation after its move to the signal workspace. The WebAssembly kernels are unchanged.

## 0.6.1

### Patch Changes

- 8ce9107: Add bounds, integer overflow, aliasing, and termination guards across AssemblyScript kernels.

## 0.6.0

### Minor Changes

- 7e29a12: Extend special functions to complex and extended domains (Faddeeva `wofz`, complex `erf`/`erfc`/`erfi`/`erfcx`/`dawson`, complex/scaled Bessel and Airy families, negative-`m` and complex elliptic integrals, complete `ellipticPi`, complex Lambert W and Fresnel, analytic continuation for `hyp0f1`/`hyp1f1`/`hyp2f1`/`pFq`/`polylog`/`lerchPhi`, arbitrary-order Kelvin/Mathieu/parabolic-cylinder/spheroidal/Legendre families, SciPy aliases, ND weighted `logsumexp`, `bernoulliNumbers`, `combinations` options, and CAS special-function rules) (#1627).
- a18eac6: Add import-free AssemblyScript WASM kernels for pairwise squared distances / k-means assignment (`distance.ts`), CSR sparse matrix-vector multiply / PageRank / eigenvector centrality (`spmv.ts`), and N-D multilinear interpolation gather (`interpn.ts`), wired behind measured Node 22 size bands (`#1803` Waves 3.1–3.3).

### Patch Changes

- 9956377: Fix special functions that returned a wrong value without a message where a series, a continued fraction or a quadrature stopped at a fixed number of terms, and numeric `limit` where its samples had not converged.
- a18eac6: Add pointer-ABI AssemblyScript array drivers (`chebyshev_t_ptr`, `legendre_p_ptr`) and measured `WASM_DISPATCH_POLICY` bands (`min: 1024`) for `chebyshevT` and `legendreP` on `Float64Array` inputs when WASM is loaded (Refs #1803).

## 0.5.3

### Patch Changes

- 23e8b13: Include the special-function kernel fixes from #2899 in the published WASM package (#1596). The Airy series uses double-double arithmetic from `lgamma`, and the Carlson elliptic integrals iterate to full double precision.

## 0.5.2

### Patch Changes

- 81a0d18: Complex `asec`, `acsc`, `asech`, `acsch`, `acoth` and `acot` are accurate near their branch points (#1867); `lgamma` is within one ulp and its WASM kernel returns the same bits (#1872); the counting functions of numbers return the correctly rounded value of the exact integer (#1872).
  
  Breaking: `composition` with a number and a bigint or Fraction argument returns a number (before: a BigNumber or a Fraction); `stirlingS2` with a Fraction and a number returns a number (before: a Fraction), and a Fraction with a BigNumber throws (before: a Fraction); `stirlingS2(1e6, 1e6)` is 1 and `stirlingS2(1e9, 2)` Infinity (before: a RangeError); `stirlingS2` of bigints throws a RangeError above 10^6 table cells; the number results of the counting functions change in their last digits where they were not correctly rounded.
  
  Breaking (#1872, follow-up): `divide(bigint, bigint)` returns the exact Fraction (before: the truncated bigint; `floorDivide` is new); `pow(bigint, bigint)` with a negative exponent throws a RangeError (before: a Fraction); `subtract`, `divide` and `pow` of a bigint and a number return a number (before: a Fraction); a Fraction argument of exp, log, sin and the other real transcendental functions returns a number (before: a Complex); `modPow` of three numbers returns a number (before: a bigint); `digitSum` of a bigint returns a bigint; `chineseRemainder` of numbers throws a RangeError when the solution is above 2^53 − 1.

## 0.5.1

### Patch Changes

- 576726b: `besselJ` and `besselY` give the value for a very small `x`. Before, `besselJ(-0.5, 1e-300)` and `besselY(-0.3, 1e-300)` were `NaN`, `besselJ(0.5, 5e-324)` was `0`, `besselJ(2, 1e-16)` was `0` (the value is `1.25e-33`) and `besselY(2, 5e-324)` was `NaN`. Now a power series (J) and Temme's series (Y) run for `x < 1e-5`, every division is by `x`, and a result outside the double range is a signed `Infinity`. `sin(pi x)` of a number next to a non-zero integer loses digits when `pi * x` is rounded first. A new helper reduces `x` exactly and then multiplies. `gamma(-1.0000001)` is `9999999.5713771343` and was `9999999.569845542`. `lgamma(-1.0000001)`, `gamma` of a Complex number, `zeta` of a negative argument and `besselJ(-1.0000001, 1e-10)` have the same correction. The integer-order `besselJ` of `|x| < 1e-15` is `(x/2)^n / n!` in JavaScript and in the AssemblyScript kernel `besselJn`, with the same bits: `J_2(2e-16)` was `0` in the kernel and is `5e-33`. The kernel also returns `0` at once when the zero bound of J holds. `besselJ0`, `besselJ1`, `besselY0` and `besselY1` use the ascending series to `x = 4`, CF1 and Steed's CF2 below `x = 17`, and the Hankel expansion with the exact phase from `x = 17`. Before, the series ran to `x = 13` and cancelled (`besselY1(12.999999)` was 88820 units of 2^-52 off), and the rounded phase gave `besselJ1(1e17)` the wrong sign. The integer-order `besselJ` and `besselY` start from these values. The AssemblyScript kernels use the same rule, the amplitude `sqrt(2 / pi / x)` (it was `0` above `x = 5.7e307`) and the `-Infinity` bound of `Y_n` (`Y_2(5e-324)` was `NaN`). `digamma` of a negative argument reduces `pi x` exactly (it was 1.65e10 units off next to a negative integer). (Refs #1334)
- 576726b: `legendreP`, `chebyshevT`, `hermiteH` and `laguerreL` give a signed `Infinity` when the value leaves the double range. Before, the recurrence gave `Infinity - Infinity` and the result was `NaN`: `hermiteH(1000, 1.5)` was `NaN` and is `-Infinity`. `hermiteH` and `laguerreL` now run the recurrence with a power-of-2 scale, so the sign of the result is exact, and a value inside the range is unchanged. `hermiteH` has an order limit of 2500000000, as `laguerreL` has: an order above it throws `RangeError`. Before, a `NaN` ended the loop after a few hundred steps, and the call returned `NaN`. One call at the limit takes about 20 seconds. The AssemblyScript functions `legendreP`, `chebyshevT`, `hermiteH` and `laguerreL` follow the same rule, and the AssemblyScript `lgamma` reduces `sin(pi x)` exactly. The WASM binary and its SHA-384 manifest change. (Refs #1332)
- 0c124c0: Compute signed Hermite overflows from a phase bound when possible. Above degree 10,000,000, an input whose sign cannot be certified raises promptly. Certified overflows are still supported up to the existing degree limits.

## 0.5.0

### Minor Changes

- 89f1ec7: The binaries `mathts.wasm` and `mathts-debug.wasm` of the package have no import any more. The build sets `use: ["abort=src/abort/trapAbort"]` in `asconfig.json`, so an abort calls a function of the binary that traps, and no host function `env.abort` is necessary. Node reads each import of a WebAssembly module as a package name, so `import('@danielsimonjr/mathts-wasm/wasm')` failed with `ERR_MODULE_NOT_FOUND`. Now Node loads both binary subpaths as WebAssembly ES modules (Node 22.12 needs `--experimental-wasm-modules`; Bun returns the file path as `default`), and any runtime instantiates them with an empty import object. The subpaths `./wasm` and `./debug` have a `default` condition, so `require.resolve` finds the files. The new subpath `./debug.js` exports the glue of the debug build. An abort stores its message, file, line and column in globals of the binary (new exports `abort_take`, `abort_message`, `abort_file`, `abort_line` and `abort_column`) and traps as `WebAssembly.RuntimeError`. The glue turns the trap into `Error('<message> in <file>:<line>:<column>')`, the text of before. `functions` and `matrix` ship the rebuilt binary (64867 bytes, no import). `@danielsimonjr/mathts-core` exports `guardWasmAborts`, `translateWasmAbort` and `WASM_ABORT_TEXT` from `/internal`, and the loaders of `matrix` and `functions` use them. An abort that a call of their WASM tier reaches is the same `Error` as before (`WASM abort`; `AS WASM abort` from `WASMBackend`), and its `cause` now holds the message and the position of the abort. The loaders no longer print a `console.error` line for an abort. Their `getImports()` is empty. (Refs #1019)

### Patch Changes

- f4df499: Matrix input and degenerate input of the signal functions now give a correct value or a named error. Results before the change:
  
  - `dct`, `idct`, `dst`, `idst`, `hilbertTransform` and `spectrogram` of a Matrix returned `[null]`, `[]` or a `RangeError` about `NaN`. Each now throws `TypeError: <name>: signal must be an array or a typed array`. Arrays and typed arrays give the same values as before.
  - `fftshift` and `ifftshift` of a Matrix threw `arr.slice is not a function`. They now unwrap a Matrix or a typed array and return a plain array. A nested array or a 2-D Matrix is now shifted along every axis, as NumPy does: `fftshift([[1, 2], [3, 4]])` returned `[[3, 4], [1, 2]]` (the first axis only) and now returns `[[4, 3], [2, 1]]`.
  - `fftshift` and `ifftshift` of an array of odd length were swapped with respect to NumPy: `fftshift([0, 1, 2, 3, 4])` returned `[2, 3, 4, 0, 1]`. It now returns `[3, 4, 0, 1, 2]`, and `ifftshift` returns `[2, 3, 4, 0, 1]`, as `numpy.fft.fftshift` and `numpy.fft.ifftshift` do. Results for an even length are unchanged.
  - `welchPSD([5, 6])` and `welchPSD([5, 6, 7, 8], { frameLength: 2 })` returned `NaN`, because a Hann window of length 2 is `[0, 0]`. They now throw `RangeError: welchPSD: a 'hann' window of length 2 is all zeros`. Other windows of length 2 give finite values. `periodogram([5, 6])`, `csd([5, 6], [5, 6])` and `coherence([5, 6], [5, 6])` returned `NaN` for the same window and now throw `RangeError` too. `spectrogram([5, 6])` and `spectrogram([5, 6, 7, 8], { windowSize: 2 })` returned a magnitude of all zeros for the same window and now throw `RangeError` too.
  - `multiTaperPSD([1, 2, 3, 4, 5])` returned five bins on the wrong frequency grid, with the last two bins 0. Each taper is now zero-padded to `nfft`, and the result equals the NumPy periodogram of the tapered signal. For `n = 5000` and the default `nfft` of 8192, every bin above 2500 was 0. An `nfft` or a `K` that is not a positive integer returned `NaN` bins or a PSD of zeros (`multiTaperPSD([1, 2, 3, 4, 5], { nfft: 2.5 })`) and now throws `RangeError`.
  - `medfilt` and `findPeaks` of a Matrix returned `[null]` and `[]`. Each now throws a `TypeError` that names the function.
  - `medfilt` now pads the signal with zeros at both ends, as `scipy.signal.medfilt` does. This changes the values at the edges: `medfilt([0, 1, 5, 1, 0])` returned `[1, 1, 1, 1, 1]` and now returns `[0, 1, 1, 1, 0]`. A window longer than the signal is padded with zeros too: `medfilt([1, 2, 3], 1e9)` returned `[2, 2, 2]` and now returns `[0, 0, 0]`. A window size that is not a positive integer now throws `RangeError`.
  - `fftshift` and `ifftshift` of a ragged nested array returned a ragged result (`fftshift([[1, 2], [3]])` returned `[[3], [2, 1]]`). They now throw a `DimensionError` (a `RangeError`), as `rfft` does.
  - `spectrogram([])` returned 129 frequencies. It now returns no frames, no times and no frequencies, as `welchPSD([])` does.
  - `welchPSD` and `bartlettPSD` with an odd `frameLength` returned the last bin at half of its value. For an odd frame the last bin is below the Nyquist frequency, so it is doubled like the bins before it. `welchPSD([1, 5, 2, 8, 3, 9, 4, 7, 6, 10], { frameLength: 5, window: 'rect' })` returned a last bin of 11.9 and now returns 23.8. Results for an even frame are unchanged. The `welch_psd_f64` and `bartlett_psd_f64` kernels of the WASM package now return an empty array for a frame length that is not a power of two, because they zero-pad each frame to the next power of two and put the bins of any other frame on the wrong grid. The bridge sends only a power-of-two frame to a kernel, so the public functions are not affected.
  
  `resample([], 2, 1)` returns `[]` and needs no change.
  
  (Refs #1145)
- 89f1ec7: The ESM glue of the package (`build/mathts.js`) now writes the output arguments of a kernel back to the caller. Before, the glue copied each typed array into wasm memory and never copied it back, so `matrix_multiply(a, 2, 2, b, 2, c)` left `c` at zeros and `array_scale_inplace([1, 2, 3], 2)` left its argument as it was. A kernel now writes back each parameter that it is contracted to write: an output buffer, an in-place buffer or a scratch buffer. The new step `scripts/patch-glue.mjs` of `gen:manifest` classifies every typed-array parameter of the 175 exports as `in` or `out` (87 `out`, 230 `in`), and the build fails when an export or a parameter is not in that list. The glue never writes an `in` parameter back. The debug glue throws `mathts glue: <export> wrote its input parameter <param>` when a kernel writes one. A plain Array works as an input and as an output. (Refs #1026)
- 89f1ec7: `round_f64` rounds a tie away from zero. Before, it used the WebAssembly instruction `nearest`, which rounds a tie to the even integer: `round_f64(0.5)` gave 0, `round_f64(2.5)` gave 2 and `round_f64(-2.5)` gave -2. Now `round_f64(0.5)` is 1, `round_f64(2.5)` is 3 and `round_f64(-2.5)` is -3. A zero input gives +0. The kernel has no configuration and applies no tolerance, so `round_f64(0.49999999999999994)` is 0, and the `round` of `@danielsimonjr/mathts-functions` gives 1 with its default `relTol`. No function of `functions`, `matrix`, `parallel`, `tensor`, `compat` or `expression` calls this kernel. (Refs #1028)
- a50902c: `besselY(n, x)` returns `-Infinity` when `Y_n(x)` is outside the double range, and it returned `NaN`. `besselY(154, 1)`, `besselY(400, 1)`, `besselY(1000, 100)` and `besselY(400.5, 1)` are `-Infinity`; `besselY(-401, 1)` is `Infinity` (the sign of a negative odd order). Values below the overflow keep their digits: `besselY(151, 1)` is -5.1999e307. The AssemblyScript kernel `bessel_yn_f64` returns the same infinities as the JS scalar. A real order with `nu / x` above about 150 was `NaN` for every `x` (the downward recurrence overflowed): `besselY(400.3, 3)` and `besselY(1000.3, 50)` are `-Infinity`, and `besselJ(300.5, 1)` is `0`. A negative non-integer order reduces `nu` modulo 2 and puts the factor `cos(nu pi)` (for `besselY`) or `-sin(nu pi)` (for `besselJ`) into the upward recurrence of `Y`, so a result that is a double stays finite where `Y_nu` alone overflows: `besselY(-100.5, 1)` is 5.94e-190 (it was -1.8e172), `besselY(-151.5001, 1)` is -2.84e305, `besselY(-152.5, 1)` is 7.63e-315, `besselJ(-152.0001, 1)` is 4.94e306, `besselY(-400.3, 1)` is `-Infinity`, `besselJ(-400.3, 1)` is `Infinity` and `besselY(-400.5, 1)` is `0`. A non-finite `x` stays `NaN`. (Refs #1289)
- 89f1ec7: The LU, inverse, determinant and QR of `WASMBackend` and the kernels `matrix_lu_decompose`, `matrix_inverse`, `matrix_determinant` and `matrix_qr_decompose` no longer compare a pivot to the absolute 1e-14. A pivot is now zero when it is at most 1e-14 times the sum of `|l|·|u|` of its own computation, so the verdict does not depend on the unit of the matrix. An infinite pivot is not zero, so `[[1, 2], [3, Infinity]]` stays regular. Before, a rank-deficient matrix times 2^20 was regular, `[[1, 0], [0, 1e-15]]` was singular, and `determinantWasm([[3e-100, 1e-100], [4e-100, 2e-100]])` returned 0 (it is 2e-200). The Householder QR skips a column only when its sub-column is exactly zero, and both QR kernels give an exact zero below the diagonal of R. The Householder QR kernel `matrix_qr_decompose` and its JavaScript twin also take the norm of a column whose largest finite entry is above 2^500 from the entries divided by that entry. The squares of such a column overflow, so the norm was `Infinity` and the result was finite and wrong: a column of three `1e200` gave `R[0][0] = -1e200`, and the value is `-1.7320508075688772e200`. Only a direct caller of the export saw this, because `WASMBackend` scales its input into range first. (Refs #1172)
- 3b2ffe6: `hypot`, the modulus of a Complex (`abs`), `norm` (the vector 2-norm, the Frobenius norm and the matrix 2-norm) and `distance` follow one rule on every path and type: the IEEE 754 rule of `hypot`. An infinite argument gives `Infinity`, also when another argument is `NaN`. Else a `NaN` argument gives `NaN`. Before, the paths did not agree: `hypot(Infinity, Infinity)` was `NaN` on the factory path, `hypot(bignumber(Infinity), bignumber(NaN))` was `NaN`, `norm([Infinity, Infinity])` and `distance([0, 0], [Infinity, Infinity])` were `NaN` for numbers and `Infinity` for BigNumbers. This rule is different from mathjs, which gives `NaN` for `hypot(Infinity, NaN)` and for `hypot(Infinity, Infinity)`. `hypot` of a list longer than 32768 numbers no longer overflows the call stack, and `distance2D`, `distance3D` and `distanceND` no longer overflow to `Infinity` for a large finite difference. The AssemblyScript `complex_abs`, `complex_to_polar` and `complex_array_abs` squared each part before the sum (Infinity above about 1e154, 0 below about 1e-162, NaN for an infinite part with a NaN part) and now take `Math.hypot`. Typed `hypot` of a BigNumber with two or more other arguments converted the BigNumber to a number; it now returns a BigNumber, as with one other argument. `gradientDescent` and the complex eigenvector of `eig` spread their vector into `Math.hypot`, which threw `RangeError` for a long vector; they now use the same long-list `hypot`. (Refs #1259)

## 0.4.1

### Patch Changes

- a0945d9: The WASM Bessel kernels use the same limits and early exits as the JS path (Fixes #1113). `bessel_jn_f64` has the zero bound, the power-of-2 rescale and the downward-sweep limit of `besselJ`. `bessel_jn_f64` and `bessel_yn_f64` stop at the first NaN. `besselJ` and `besselY` on a `Float64Array` send only an integer order in the kernel range to the kernel. Every other order stays on the JS path, which returns the JS value or throws the JS `RangeError`. Before, an order above 2147483647 wrapped to another order. Where |x| ≤ |n| the kernel result is bit-identical to the JS result, except the sign of a zero result at the edge of the zero bound. Where |x| > |n| it agrees to 1e-11 relative away from a zero of J_n, because the J0 and J1 kernels differ from JS by up to 2 ulp. The raw WASM exports `chebyshevT`, `hermiteH`, `laguerreL` and `legendreP` return NaN for a non-finite order, stop at the first NaN, and abort with an `Error` above 2147483646 (`laguerreL`: 1000000000). Before, they looped without end at 2147483647.

## 0.4.0

### Minor Changes

- b95de8a: **Breaking:** Node 20 is dropped (`engines.node` >=22.12); packed-consumer contract (#886, #888, #890, #893, #905, #912, #914, #916, #930).
  
  Every package sets `engines.node` to `>=22.12`, and CI tests 22.x and 24.x.
  
  Every `exports` entry gains a `default` condition equal to `import`, so `require()` of the ES build works at run time on Node >= 22.12 (`mathts-wasm` has top-level await and stays import-only). Node 22.12 prints an `ExperimentalWarning` for it; 22.13 and later do not. On Node 22.11 and earlier, `require()` reports `ERR_REQUIRE_ESM`; use `import()`. TypeScript accepts the `require()` of these packages from CommonJS under `moduleResolution: nodenext`; `node16` reports TS1471. Issue #736 closed docs-only because its acceptance allowed documenting ESM-only; the `default` condition is the `require(esm)` fix.
  
  Published `.d.ts` files name no Node, workerpool, DOM or WebGPU global, so strict `tsc` with no `@types/node` passes. The `mathts-gpu` handle types are the WebGPU global types when the consumer has them, and interfaces of the package when it has not. `mathts-workerpool` ships a `browser` build (the worker is one classic script), so a bundler pulls no Node builtin into `mathts-compat`. README code fences carry a runtime tag. `functions/evaluate` is not a size saving; use `mathts-expression` for a small bundle.

## 0.3.3

### Patch Changes

- a07bf29: Packaging P2 (dogfood G29): ship LICENSE in tarballs, homepage/bugs links, `exports['./package.json']`, honest `sideEffects`, JS source maps from tsdown, and workerpool types that typecheck without `@types/node` (via updated `@danielsimonjr/workerpool` patch).

## 0.3.2

### Patch Changes

- 685a2b4: Non-finite inputs (NaN, +Infinity, -Infinity) no longer hang or give a wrong number.
  
  Behaviour changes (the reason for the minor bump):
  
  - The typed `compare(NaN, x)` and `compare(x, NaN)` return `-1`, the same as mathjs and the factory `compare`. Before, they returned `0`. No function in the package calls the typed `compare`; `sort` and `partitionSelect` use the factory `compare`, which already returned `-1`.
  - New throws:
    - `nextPrime(n)` throws a `RangeError` when `n` is not finite or `n >= Number.MAX_SAFE_INTEGER`. Before, `nextPrime(Infinity)` looped forever, `nextPrime(NaN)` returned `NaN`, and a finite `n` at or above the safe-integer limit gave an inexact result.
    - `range` throws a `RangeError` when an infinite start or end gives an unbounded range. Before, it looped until memory ran out.
    - `shortestPath` throws a `TypeError` when `adj` is not an array, and a `RangeError` when `start` or `end` is not an integer. This changes one finite input: `shortestPath(adj, 0.5, 1)` returned `[]` and now throws. Before, a non-integer `end` looped forever.
    - `quad` (and `nintegrate` and `arcLength`, which call it) throws a `RangeError` for a NaN or infinite bound. Before, an infinite bound bisected to depth 50 and did not end in practice.
    - `owensT` throws a `TypeError` when an argument is missing.
    - `zipfPMF(k, s, Infinity)` throws a `RangeError`. Before, its normalising sum looped forever.
  
  Fixes:
  
  - `gcd`, `lcm` and `xgcd` return `NaN` (`xgcd`: `[NaN, NaN, NaN]`) for a NaN or infinite argument in either position. Before, they looped forever.
  - `isPrime(Infinity)` returns `false`; before, it looped forever. `isPrime(NaN)` returns `false` (was `true`).
  - `owensT(h, Infinity)` returns `(1 - Phi(|h|)) / 2`, and `owensT(h, -Infinity)` the negative value. Before, both did not end. `owensT` with a NaN argument returns `NaN`.
  - `ferrersP` with an infinite degree or order, `siegelZ` / `riemannSiegelZ` at +-Infinity, and `trigamma` / `polygamma` at -Infinity return `NaN`. Before, they looped forever.
  - `acoth`, `asech`, `acsc` and `asec` give the complex result off their real domain (for example `acoth(0.5)`). Before, they threw `TypeError: ... is not a function`, because the core Complex type has no such methods.
  - A NaN in any argument gives `NaN` for `fQuantile`, `gammaQuantile`, `studentTQuantile`, `studentizedRangeCDF`, `studentizedRangeQuantile`, `jacobiSN`, `jacobiCN`, `jacobiDN`, `skellamPMF`, `zipfPMF`, `clamp` (a NaN bound) and `ferrersP` (a NaN `x`). Before, they returned a finite number (for example `studentTQuantile(NaN, 2)` gave about -1000), or threw for a NaN parameter (`studentizedRangeQuantile`, `skellamPMF`). Every distribution object's `quantile(NaN)` also gives `NaN`.
  - `erfc(NaN)` (JS and the AssemblyScript kernel), `normalCDF` with a NaN in any position, `primePi(NaN)`, the three-argument median and `zeta(NaN)` return `NaN`. Before, they returned 2, 1, 0, a sorted element and 1.
  
  Other finite inputs give the same results as before.

## 0.3.1

### Patch Changes

- 4f1d0fc: Sprint 2R assembly clone-merge G0–G5: shared `@inline` `f64-buffer.ts` helpers (`f64Min`/`f64Max`/`f64Add`/`f64Sub`/`f64Mul`/`f64Div`) for array/matrix/complex-array export wrappers. Wasm export names and semantics unchanged; manifest SHA-384 regenerated by build.
- 3ce0ef0: Share AssemblyScript Airy Ai/Bi series loop (`_airySeries`) with post-loop combine (clones plan PR-I).
- b1bdef8: Replace `export type *` barrels with named type re-exports (tree-sitter-typescript 0.23.2) and drop `@inline` on private AssemblyScript sort helpers so `repo-tools clones` reports `parseErrors=0`.
- 45d691e: Stop shipping unused TypeScript `MathTSWasm` bindings; consumers load the binary via `functions` and `matrix` loaders with SHA-384 verification.

## 0.3.0

### Minor Changes

- 8b0f960: Repeated calls no longer grow linear memory for good. The binary uses the stub runtime, which never frees.
  
  - **New export `heap_reset()`.** It rolls the stub runtime's bump allocator back to the heap start. A host that makes repeated managed-ABI calls can call it when no allocation is live, which bounds memory by the largest single call. It is safe because no module state lives on the heap: every module-level binding is a scalar constant. The `functions` bridges call it after each managed call.
  - **The decomposition kernels allocate nothing when given scratch.**
    - `matrix_lu_decompose` eliminates in `u_out` instead of an internal n×n copy, which leaked 32 KiB per 64×64 call.
    - `matrix_determinant` drops a permutation array it never read.
    - `matrix_inverse` solves in place in `result`, and keeps the row permutation in `work` when `work` has n·n + n entries.
    - `matrix_qr_decompose` takes an optional sixth argument `v_work` (length m) for its Householder vector.
  
    Callers that pass the old arguments get the same results, and the kernels then allocate as before. The arithmetic is unchanged: 30/30 decomposition diff checks pass against the reference.

## 0.2.3

### Patch Changes

- 57c8ffd: Rebuilt binary from unchanged AssemblyScript source: same exports, differently optimized code section.

## 0.2.2

### Patch Changes

- 7b2b651: Remove 8 dead (unreachable, unexported, untested) source files surfaced by the upgraded dependency-graph tool: `expression` `ArgumentsError.ts`; `functions` `utils/{function,log,lruQueue,bignumber/constants}.ts` (a closed import subgraph reachable from nothing); `matrix` `types.ts`; `parallel` `workers/compute.worker.ts` (a superseded worker never built — `matrix.worker.ts` is the live one); `wasm` `env/abort.ts` (a custom AssemblyScript abort handler never wired via asconfig, tree-shaken by `asc`). None were reachable from any package entry point or build root, so the published bundles are byte-identical; this is a source-tree cleanup. Verified: build 22/22, wasm build, typecheck 28/28, test 44/44, eslint clean.

## 0.2.1

### Patch Changes

- 22427a8: Dead-code sweep: remove all 31 verified-unreferenced exports flagged by the fixed dependency-graph unused-analysis (plus 4 cascade orphans), ~630 LOC. None were public API — every symbol was verified unimported by source, tests, docs, and factory name-string dispatch before deletion. Highlights: the mathjs number-only-bundle factory remnants (`createNthRootNumber`, `createCompareTextNumber`, `createEqualScalarNumber`, `createBigNumberClass`, `createComplexClass`, `createArgumentsError`, `createIndexError`), the dead `functions/src/expression/operators.ts` precedence/associativity chain (the live copy is the `expression` package's own), orphan utils (`initial`, `toObject`, `noIndex`/`noSubset`, `endsWith`/`escape`, `operatorPrecedence`), unused JSON/type contracts, `SI_PREFIX_KEYS`, and AssemblyScript complex-constant helpers. The unused-analysis deletion-candidate count is now **0**.

## 0.2.0

### Minor Changes

- Remove the scalar eig/svd AssemblyScript kernels (`matrix_eig_symmetric`, `matrix_eig_general`, `matrix_spectral_radius`, `matrix_svd`, `matrix_singular_values`) — they were 0.2–0.7× the JS path and worsened with size, and are no longer used (matrix's eig/svd run on JS). The SIMD matmul kernel and the LU/QR/Cholesky/inverse/determinant decompositions — the measured WASM wins — are kept. Binary drops from 30 to 28 source files (318→314 exports).

## 0.1.5

### Patch Changes (Special-function accuracy fixes)

Surfaced by the new differential harness (`npm run test:diff`, mpmath goldens).
All 140 special-function cases and 30 decomposition checks now pass to <1e-9.

- **Bessel J0/J1/Y0/Y1 rewritten** from the low-order Numerical Recipes
  rational approximations (~1e-7 for J, ~1e-4 for Y) to ascending series
  (|x| <= 13) + Hankel asymptotic (|x| > 13), both with in-loop-generated
  coefficients. Now accurate to ~f64 precision.
- **`bessel_jn` recurrence direction fixed**: forward (upward) recurrence is
  unstable when n > x, so those cases now use Miller's backward recurrence
  (previously forward was used whenever n <= 20, giving up to ~1e-3 error,
  e.g. J5(1)).
- **Miller backward recurrence off-by-one fixed**: it returned J\_{n+1} instead
  of J_n (latent — previously only reachable for n > 20).
- **Airy Ai/Bi negative-argument asymptotic fixed**: the P/Q series were
  non-alternating and the sin/cos pairing was wrong (DLMF 9.7.9/9.7.10),
  giving ~60% error at e.g. Ai(-5). Now correct.
- **Airy asymptotic coefficients generated by recurrence** (DLMF 9.7.2): the
  hardcoded u_5/u_6 were wrong, capping accuracy at ~1e-7; generation also
  permits optimal-truncation term counts. Airy now <1e-9 across the domain.
- **`matrix_qr_decompose` doc clarified**: `q_out` is stored as Q^T
  (`A = Q^T * R`), matching the matrix-package convention — behavior
  unchanged, header comment corrected (was misleadingly "orthogonal Q").

## 0.1.4

### Patch Changes (Packaging fix)

- Fix package entry points: `main`, `types`, and the `.` export pointed at
  `build/release.js` / `build/release.d.ts`, which the AssemblyScript build
  never emits (asconfig's release target outputs `build/mathts.wasm` with ESM
  bindings `build/mathts.js` / `build/mathts.d.ts`). A direct
  `import '@danielsimonjr/mathts-wasm'` therefore resolved to a nonexistent
  file in 0.1.1–0.1.3. Entry points now reference the real `build/mathts.js`
  / `build/mathts.d.ts`. No source or WASM-binary changes — the `mathts.wasm`
  binary is byte-identical to 0.1.3.

## 0.1.3

### Patch Changes (Security — additive)

- 3ef899c: `loadWasm()` in `assembly/src/bindings/wasm-loader.ts` now
  verifies a SHA-384 manifest before compile in both `fetch` and
  `fs.readFileSync` paths. Mismatch throws before instantiation. Manifest
  defaults to soft-fail when absent for legacy compat.

## 0.1.1

### Patch Changes

- e771b4e: Fix all pre-existing build, typecheck, and configuration issues across the monorepo.

  ### assembly/ (WASM)
  - Fix AssemblyScript build: prefix 114 bare math calls with `Math.`, fix abort path in asconfig.json
  - Add 6 missing inverse trig methods to Complex class (asin, acos, atan, asinh, acosh, atanh)
  - Fix complex_pow calling wrong method (pow → powReal for f64 args)

  ### expression/
  - Enable build: fix broken types.ts import, create tsconfig.json, restore build script
  - Copy shared mathjs utils into package, fix 60+ import paths
  - Export missing types (CompiledExpression, StringOptions), clean up unused @ts-expect-error directives

  ### parallel/ + matrix/ + compat/
  - Fix typecheck failures caused by workerpool shipping raw .ts sources
  - Create workerpool type stub (parallel/types/workerpool.d.ts) with full declarations
  - Redirect workerpool resolution via tsconfig paths in all affected packages

  ### All packages
  - Add @types/node to all 7 workspace package devDependencies
  - Add vitest.config.ts to 5 packages missing local test configs
  - Fix missing beforeAll/afterAll imports in ParallelMatrix tests
