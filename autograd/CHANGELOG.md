# @danielsimonjr/mathts-autograd

## 0.7.5

### Patch Changes

- db33d88: Speed up workbook previews and saves, expression evaluation, numeric kernels and WebAssembly operations. Preserve saved edits, dependency values and numeric behavior when reusing cached results.
- Updated dependencies [db33d88]
  - @danielsimonjr/mathts-core@0.33.4
  - @danielsimonjr/mathts-tensor@0.6.2

## 0.7.4

### Patch Changes

- Updated dependencies [f24baca]
- Updated dependencies [7e29a12]
- Updated dependencies [76f1abe]
- Updated dependencies [7e29a12]
- Updated dependencies [e38a8f7]
- Updated dependencies [b6c1673]
- Updated dependencies [3a30ee9]
- Updated dependencies [8086028]
- Updated dependencies [903097d]
- Updated dependencies [903097d]
- Updated dependencies [9956377]
- Updated dependencies [829878a]
- Updated dependencies [9956377]
- Updated dependencies [a18eac6]
- Updated dependencies [3daae79]
- Updated dependencies [cd764a6]
- Updated dependencies [a18eac6]
- Updated dependencies [9956377]
- Updated dependencies [cf3396a]
- Updated dependencies [d496cf8]
- Updated dependencies [9956377]
  - @danielsimonjr/mathts-tensor@0.6.0
  - @danielsimonjr/mathts-core@0.33.0

## 0.7.3

### Patch Changes

- Updated dependencies [c1d3ed6]
- Updated dependencies [525734a]
  - @danielsimonjr/mathts-core@0.32.0
  - @danielsimonjr/mathts-tensor@0.5.5

## 0.7.2

### Patch Changes

- 0101773: ComputePool: parallelConv, distanceMatrix, parallelStatProd, mean, std, min and max read their own DEFAULT_THRESHOLD_BY_OP entries; DispatchOptions accepts a per-call taskTimeout that reaches every worker task; a timed-out worker is killed after 1,000 ms instead of after the idle timeout. Correct stale source comments in the Bessel kernels and DualTensor.mul (Closes #2678, Closes #2679).
- Updated dependencies [1db8f5a]
- Updated dependencies [b5c3a08]
- Updated dependencies [81a0d18]
- Updated dependencies [f712d08]
- Updated dependencies [0c31994]
- Updated dependencies [37dd8a8]
- Updated dependencies [2355d55]
- Updated dependencies [06c0267]
- Updated dependencies [8e10287]
- Updated dependencies [74b1ee6]
- Updated dependencies [41819c8]
- Updated dependencies [80b5234]
- Updated dependencies [c6d0432]
- Updated dependencies [7f076f4]
- Updated dependencies [06d6041]
- Updated dependencies [8720bd9]
- Updated dependencies [432a0b0]
- Updated dependencies [b03622e]
- Updated dependencies [c77aae6]
- Updated dependencies [faf8abb]
- Updated dependencies [01620eb]
- Updated dependencies [c102550]
- Updated dependencies [2d841de]
- Updated dependencies [e6f5401]
- Updated dependencies [3f14de9]
- Updated dependencies [6aaf0dc]
- Updated dependencies [ff586ee]
- Updated dependencies [b03622e]
- Updated dependencies [59a9656]
- Updated dependencies [e01bb6f]
- Updated dependencies [81a0d18]
- Updated dependencies [957933f]
- Updated dependencies [2d841de]
- Updated dependencies [6321c2e]
  - @danielsimonjr/mathts-core@0.31.0
  - @danielsimonjr/mathts-tensor@0.5.4

## 0.7.1

### Patch Changes

- 7704089: Publish the source changes that were missing from the previous npm versions so that the runtime dependencies expose the contracts used by the functions bundle. Compute determinants, means, and covariances without premature overflow. Apply instance precision to BigNumber arithmetic, simplify exact radical identities before numerical approximation, and clarify errors for untracked autodiff operands.
- Updated dependencies [7704089]
  - @danielsimonjr/mathts-core@0.30.1
  - @danielsimonjr/mathts-tensor@0.5.3

## 0.7.0

### Minor Changes

- f7e787a: Add a single-trace Jacobian diagonal API for same-shape elementwise maps.

## 0.6.2

### Patch Changes

- a5bc409: `Tensor.matmul` and `TapedTensor.matmul` follow the NumPy `matmul` rules. A rank-1 operand gets an added axis that the result drops (`ones(3).matmul(ones(3))` is a rank-0 tensor of value 3). The batch axes are right-aligned and broadcast, so `ones(4, 3, 5) @ ones(5, 2)` has shape `[4, 3, 2]` and `ones(1, 2, 2) @ ones(3, 2, 2)` has shape `[3, 2, 2]`. The gradient of a broadcast operand is the sum of the full-batch gradient over the repeated axes. `TapedTensor.matmul` of a batched left operand and a rank-2 right operand (`[...batch, m, k] @ [k, n]`) is one matrix product of the folded rows, so the right operand is not copied for each batch entry. (Refs #992)
- 789a41a: `expm` of a matrix returns a matrix of the same class and storage. Before, `expm(matrix(A))` returned a native `DenseMatrix` with no `size` method, and `expm(sparse(A))` returned an Array. Now a dense matrix gives a dense matrix, a sparse matrix gives a sparse matrix of its own kind, and an Array gives an Array. A matrix with one or three dimensions now throws the square error with its real size. A matrix that is not square throws a `RangeError` at every site, as in mathjs; before, the same rule threw a plain `Error` at some sites. Each message stays the same, except `eigsh`: an empty input throws `eigsh: dense matrix input must be non-empty`, and a ragged input throws `eigsh: dense matrix input must be square`. A `catch` of `Error` still catches the error. `pinv`, `re`, `im`, `arg` and `setDistinct` of a matrix give a matrix (they gave an Array); `pinv([])` is `[]`, and a 1-D matrix gives a 1-D result. (Refs #1264)
- Updated dependencies [3b2ffe6]
- Updated dependencies [ba1fdea]
- Updated dependencies [33acba1]
- Updated dependencies [789a41a]
- Updated dependencies [a5bc409]
- Updated dependencies [3b2ffe6]
- Updated dependencies [b866b34]
- Updated dependencies [789a41a]
- Updated dependencies [3b2ffe6]
- Updated dependencies [3b2ffe6]
- Updated dependencies [b866b34]
- Updated dependencies [89f1ec7]
- Updated dependencies [a7c47d4]
- Updated dependencies [3b2ffe6]
- Updated dependencies [a7c47d4]
- Updated dependencies [ba1fdea]
- Updated dependencies [b866b34]
  - @danielsimonjr/mathts-core@0.30.0
  - @danielsimonjr/mathts-tensor@0.5.2

## 0.6.1

### Patch Changes

- 1249122: Document that `TapedTensor.binaryCrossEntropy` takes logits, not probabilities, returns one loss per element, and exists only as a method (Refs #1017). Before: the JSDoc said only "with logits" and `docs/api/autograd.md` omitted the method. After: both state the formula, the shapes, the gradient (`sigmoid(x) - t`) and the `[0.8, 0.3]` worked example. No behaviour change.
- Updated dependencies [fe2cf32]
- Updated dependencies [b1977e7]
- Updated dependencies [fbc5277]
- Updated dependencies [4304ad1]
- Updated dependencies [f7a4aa7]
- Updated dependencies [c4ddb8c]
- Updated dependencies [1629b29]
- Updated dependencies [2771df1]
- Updated dependencies [852f6e2]
- Updated dependencies [9a720bf]
- Updated dependencies [1906ed4]
- Updated dependencies [a5a8eff]
- Updated dependencies [aa18779]
- Updated dependencies [3929108]
- Updated dependencies [404e8a4]
- Updated dependencies [db3f34f]
  - @danielsimonjr/mathts-core@0.29.0
  - @danielsimonjr/mathts-tensor@0.5.1

## 0.6.0

### Minor Changes

- b95de8a: **Breaking:** Node 20 is dropped (`engines.node` >=22.12); packed-consumer contract (#886, #888, #890, #893, #905, #912, #914, #916, #930).
  
  Every package sets `engines.node` to `>=22.12`, and CI tests 22.x and 24.x.
  
  Every `exports` entry gains a `default` condition equal to `import`, so `require()` of the ES build works at run time on Node >= 22.12 (`mathts-wasm` has top-level await and stays import-only). Node 22.12 prints an `ExperimentalWarning` for it; 22.13 and later do not. On Node 22.11 and earlier, `require()` reports `ERR_REQUIRE_ESM`; use `import()`. TypeScript accepts the `require()` of these packages from CommonJS under `moduleResolution: nodenext`; `node16` reports TS1471. Issue #736 closed docs-only because its acceptance allowed documenting ESM-only; the `default` condition is the `require(esm)` fix.
  
  Published `.d.ts` files name no Node, workerpool, DOM or WebGPU global, so strict `tsc` with no `@types/node` passes. The `mathts-gpu` handle types are the WebGPU global types when the consumer has them, and interfaces of the package when it has not. `mathts-workerpool` ships a `browser` build (the worker is one classic script), so a bundler pulls no Node builtin into `mathts-compat`. README code fences carry a runtime tag. `functions/evaluate` is not a size saving; use `mathts-expression` for a small bundle.

### Patch Changes

- Updated dependencies [2635bbb]
- Updated dependencies [ee3dff3]
- Updated dependencies [aa76758]
- Updated dependencies [ee3dff3]
- Updated dependencies [799b0fe]
- Updated dependencies [ee3dff3]
- Updated dependencies [b95de8a]
  - @danielsimonjr/mathts-core@0.28.0
  - @danielsimonjr/mathts-tensor@0.5.0

## 0.5.0

### Minor Changes

- 0a2a4f0: Fix repeated `Tape.backward()` gradient accumulation (stale intermediate cotangent slots). Add `detach`, `Tape.noGrad`, `reshape`, ReLU/GELU/softmax/cross-entropy on `TapedTensor`, rank-N `grad()` input, and honest README limits. Seal the tape after `backward()` until `reset()` to prevent unbounded graph growth.

### Patch Changes

- 48014e2: Fix TapedTensor and DualTensor elementwise add/mul to use Tensor broadcasting rules, including scalar add and correct gradient reduction over broadcast axes (issue #747).
- a07bf29: Packaging P2 (dogfood G29): ship LICENSE in tarballs, homepage/bugs links, `exports['./package.json']`, honest `sideEffects`, JS source maps from tsdown, and workerpool types that typecheck without `@types/node` (via updated `@danielsimonjr/workerpool` patch).
- Updated dependencies [ef236dc]
- Updated dependencies [adcebad]
- Updated dependencies [17f64da]
- Updated dependencies [b5f036d]
- Updated dependencies [a75b3d0]
- Updated dependencies [0c40e8e]
- Updated dependencies [7247de3]
- Updated dependencies [e7939a7]
- Updated dependencies [a07bf29]
- Updated dependencies [ca97716]
  - @danielsimonjr/mathts-core@0.27.0
  - @danielsimonjr/mathts-tensor@0.4.0

## 0.4.5

### Patch Changes

- Updated dependencies [2f73d66]
  - @danielsimonjr/mathts-core@0.26.0
  - @danielsimonjr/mathts-tensor@0.3.5

## 0.4.4

### Patch Changes

- Updated dependencies [42f3c97]
  - @danielsimonjr/mathts-core@0.25.0
  - @danielsimonjr/mathts-tensor@0.3.4

## 0.4.3

### Patch Changes

- Updated dependencies [e7a003e]
  - @danielsimonjr/mathts-core@0.24.0
  - @danielsimonjr/mathts-tensor@0.3.3

## 0.4.2

### Patch Changes

- Updated dependencies [3628d5a]
  - @danielsimonjr/mathts-core@0.23.0
  - @danielsimonjr/mathts-tensor@0.3.2

## 0.4.1

### Patch Changes

- Updated dependencies [09b4dde]
- Updated dependencies [ac4212b]
- Updated dependencies [2a6c91d]
- Updated dependencies [0de3d7a]
- Updated dependencies [2fd73e8]
  - @danielsimonjr/mathts-core@0.22.0
  - @danielsimonjr/mathts-tensor@0.3.1

## 0.4.0

### Minor Changes

- 78f8a1c: Binary `TapedTensor` ops throw a clear error when their operands come from different `Tape`s. `Tape.backward` replays only the nodes up to the output op. Add `Tape.reset()` to clear recorded nodes, closures and gradient slots; a `TapedTensor` from before the reset throws when used afterwards (`TapedTensor.epoch`).

### Patch Changes

- Updated dependencies [78f8a1c]
- Updated dependencies [78f8a1c]
  - @danielsimonjr/mathts-core@0.21.1
  - @danielsimonjr/mathts-tensor@0.3.0

## 0.3.21

### Patch Changes

- Updated dependencies [3652c57]
  - @danielsimonjr/mathts-core@0.21.0
  - @danielsimonjr/mathts-tensor@0.2.27

## 0.3.20

### Patch Changes

- dc47a4b: Sprint 2R near-clone reduction: shared `renderRelational` for RelationalNode string/TeX output, `prepareTransformArrayAndCallback` for filter/forEach transform arg compilation, and `scatterArgExtrema` for TapedTensor max/min adjoints. Public APIs unchanged.
- 0589dca: Share the taped sum/mean reduced-axis backward scatter via `addReducedBroadcast` (mean keeps `/ N` rounding).
- 6e7532e: Sprint 2R clone reduction: shared `assertSameShape` for DualTensor/TapedTensor; unified ConditionalNode/RangeNode render helpers; `getStringSubset` barrel export with shared string subset body for functions `subset`.
- Updated dependencies [9f5a065]
- Updated dependencies [83d8074]
- Updated dependencies [d7daec0]
- Updated dependencies [19c4ba7]
- Updated dependencies [11c4559]
- Updated dependencies [a6cf17a]
- Updated dependencies [2fd47ee]
- Updated dependencies [3345ca5]
- Updated dependencies [9009676]
- Updated dependencies [b1bdef8]
- Updated dependencies [b2a24a0]
- Updated dependencies [1f52df2]
- Updated dependencies [2fd47ee]
  - @danielsimonjr/mathts-core@0.20.0
  - @danielsimonjr/mathts-tensor@0.2.26

## 0.3.19

### Patch Changes

- Updated dependencies [61426de]
  - @danielsimonjr/mathts-core@0.19.0
  - @danielsimonjr/mathts-tensor@0.2.25

## 0.3.18

### Patch Changes

- Updated dependencies [15adc89]
  - @danielsimonjr/mathts-core@0.18.0
  - @danielsimonjr/mathts-tensor@0.2.24

## 0.3.17

### Patch Changes

- Updated dependencies [f31f5ee]
  - @danielsimonjr/mathts-core@0.17.0
  - @danielsimonjr/mathts-tensor@0.2.23

## 0.3.16

### Patch Changes

- Updated dependencies [5b7ca6d]
  - @danielsimonjr/mathts-core@0.16.0
  - @danielsimonjr/mathts-tensor@0.2.22

## 0.3.15

### Patch Changes

- a13ce7e: The published `.d.ts` files now carry explicit `.js` extensions on relative imports, so a consumer on `moduleResolution` `node16` or `nodenext` can use them.
  
  Declaration emit runs under `module`/`moduleResolution` `nodenext` (`tsconfig.dts.base.json`). `tsc` copies a relative specifier into the `.d.ts` verbatim and synthesises one for an inferred type, so the emit mode is what decides whether the extension is there. An extensionless relative import in `src` is now a build error instead of a silent consumer break. A NodeNext consumer type check of the packed tarballs reported 60 errors before this change (53 TS2834, 7 TS2709) and reports 0 after it.
  
  `@danielsimonjr/mathts-functions` also imports `Decimal` and `Complex` as named exports of `decimal.js` and `complex.js`. NodeNext resolves those two packages as CommonJS, where the default export is a namespace and not usable as a type (TS2709).
- Updated dependencies [a13ce7e]
  - @danielsimonjr/mathts-core@0.15.4
  - @danielsimonjr/mathts-tensor@0.2.21

## 0.3.14

### Patch Changes

- Updated dependencies [57c8ffd]
- Updated dependencies [57c8ffd]
  - @danielsimonjr/mathts-core@0.15.0
  - @danielsimonjr/mathts-tensor@0.2.20

## 0.3.12

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.13.0
  - @danielsimonjr/mathts-tensor@0.2.17

## 0.3.11

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.12.0
  - @danielsimonjr/mathts-tensor@0.2.16

## 0.3.10

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.11.0
  - @danielsimonjr/mathts-tensor@0.2.15

## 0.3.9

### Patch Changes

- Updated dependencies [000679d]
  - @danielsimonjr/mathts-core@0.10.0
  - @danielsimonjr/mathts-tensor@0.2.12

## 0.3.8

### Patch Changes

- Updated dependencies [397493e]
  - @danielsimonjr/mathts-core@0.9.0
  - @danielsimonjr/mathts-tensor@0.2.11

## 0.3.7

### Patch Changes

- Updated dependencies [a726fd7]
  - @danielsimonjr/mathts-core@0.8.0
  - @danielsimonjr/mathts-tensor@0.2.10

## 0.3.6

### Patch Changes

- Updated dependencies [b8bf018]
  - @danielsimonjr/mathts-core@0.7.0
  - @danielsimonjr/mathts-tensor@0.2.9

## 0.3.5

### Patch Changes

- Updated dependencies [cb4bebf]
- Updated dependencies [a5b5af6]
  - @danielsimonjr/mathts-core@0.6.0
  - @danielsimonjr/mathts-tensor@0.2.6

## 0.3.4

### Patch Changes

- Updated dependencies [779fcde]
  - @danielsimonjr/mathts-core@0.5.0
  - @danielsimonjr/mathts-tensor@0.2.5

## 0.3.3

### Patch Changes

- Updated dependencies [5611a77]
- Updated dependencies [25b80ed]
- Updated dependencies [d27e0a5]
- Updated dependencies [82bb0b1]
  - @danielsimonjr/mathts-core@0.4.0
  - @danielsimonjr/mathts-tensor@0.2.4

## 0.3.2

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.3.0
  - @danielsimonjr/mathts-tensor@0.2.2

## 0.3.1

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.2.0
  - @danielsimonjr/mathts-tensor@0.2.1

## 0.3.0

### Minor Changes

- - **feat (GC9):** `TapedTensor.pow(taped, taped)` — variable-exponent reverse-mode AD.
  - **feat (GC15):** JAX-style `grad` / `valueAndGrad` / `derivative` / `jacobian` —
    ergonomic autodiff over plain numbers / Float64Arrays (function written in
    AD-aware TapedTensor ops).

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-tensor@0.2.0

## 0.2.0

### Minor Changes

- 522d18a: Expand the differentiable elementwise op surface for both AD modes.

  Reverse-mode `TapedTensor` gains the extended transcendentals: `sinh`, `cosh`,
  `tanh`, `asin`, `acos`, `atan`, `asinh`, `acosh`, `atanh`, `log2`, `log10`,
  `log1p`, `expm1`, `cbrt`, `sign`, and the binary `atan2`.

  Forward-mode `DualTensor` (previously `add`/`sub`/`mul`/`scale` only) is brought
  to full parity with reverse-mode: `divide`, `exp`, `log`, `sin`, `cos`, `tan`,
  `sqrt`, `square`, `pow`, `reciprocal`, `abs`, plus all of the extended set above
  and `atan2`.

  Every op is validated against its closed-form derivative; reverse-mode ops also
  cross-check against central finite differences. Additive and backward-compatible.

## 0.1.3

### Patch Changes

- Switch inter-package dependencies from exact pins to caret (`^`) ranges so compatible patch releases of MathTS packages propagate without a full-tree republish.

## 0.1.2

### Patch Changes

- Matched-set repin to `@danielsimonjr/mathts-core@0.1.4` (adds BigNumber `toBinary`/`toOctal`/`toHexadecimal`) and updated internal pins.

## 0.1.1

### Patch Changes

- Pin internal `@danielsimonjr/mathts-*` dependencies to exact versions instead of `*`, so a matched package set always installs together.
- Rebuilt against `@danielsimonjr/mathts-core@0.1.3`, which restores the missing `Unit` export.
