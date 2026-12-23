# @danielsimonjr/mathts-parser

## 0.3.2

### Patch Changes

- Updated dependencies [134ff20]
- Updated dependencies [7e29a12]
- Updated dependencies [7e29a12]
- Updated dependencies [b6c1673]
- Updated dependencies [e4f4f4e]
- Updated dependencies [134ff20]
- Updated dependencies [903097d]
- Updated dependencies [903097d]
- Updated dependencies [9956377]
- Updated dependencies [829878a]
- Updated dependencies [9956377]
- Updated dependencies [a18eac6]
- Updated dependencies [3daae79]
- Updated dependencies [8334a0a]
- Updated dependencies [cd764a6]
- Updated dependencies [a18eac6]
- Updated dependencies [134ff20]
- Updated dependencies [9956377]
- Updated dependencies [134ff20]
- Updated dependencies [cf3396a]
- Updated dependencies [9956377]
  - @danielsimonjr/mathts-expression@0.16.0
  - @danielsimonjr/mathts-core@0.33.0

## 0.3.1

### Patch Changes

- Updated dependencies [c1d3ed6]
- Updated dependencies [525734a]
  - @danielsimonjr/mathts-core@0.32.0
  - @danielsimonjr/mathts-expression@0.15.1

## 0.3.0

### Minor Changes

- b03622e: BREAKING: MathTS-owned names no longer carry the `mathjs` name, and the native JSON type key is `mathts` (#1800). No deprecated alias is kept.
  
  Renames: `factory_mathjsCompat` is `factory_compatBridge` (`functions`); the matrix classes `MathJSDenseMatrix` / `MathJSSparseMatrix` are `BridgeDenseMatrix` / `BridgeSparseMatrix`, so `constructor.name` changes; `MathJsInstance` is `MathTSInstance`; the alias `MathJsConfig` of `core/internal` is removed (use `ConfigOptions`) and `createMathjsUnitClass` is `createCompatUnitClass`; `EvaluatePolicy` is `'safe' | 'compat'` (was `'safe' | 'mathjs'`) on `expression`, `parser`, `ast` and `evaluator`; the `createParse` option `mathjsSyntax` is `compatSyntax`.
  
  JSON: `toJSON()` of every native type, and the `replacer` of `functions`, write `{ mathts: 'Complex', ... }` instead of `{ mathjs: 'Complex', ... }` (`numbers` and `units` re-export those types). Every native `reviver` / `fromJSON` reads both keys, so older JSON and JSON written by mathjs still revive. `compat` keeps writing the `mathjs` key and reads both; loading compat selects the `mathjs` key for the whole process, because it shares the native classes.
  
  `docs/migration-guide.md` has the full old-to-new table.

### Patch Changes

- Updated dependencies [2bcf965]
- Updated dependencies [1db8f5a]
- Updated dependencies [18dc341]
- Updated dependencies [b5c3a08]
- Updated dependencies [18dc341]
- Updated dependencies [6161427]
- Updated dependencies [f207f7e]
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
- Updated dependencies [ebc2851]
- Updated dependencies [c6d0432]
- Updated dependencies [c4d21a3]
- Updated dependencies [7f076f4]
- Updated dependencies [06d6041]
- Updated dependencies [432a0b0]
- Updated dependencies [b03622e]
- Updated dependencies [c77aae6]
- Updated dependencies [b7de0d6]
- Updated dependencies [faf8abb]
- Updated dependencies [01620eb]
- Updated dependencies [c102550]
- Updated dependencies [2d841de]
- Updated dependencies [e6f5401]
- Updated dependencies [d3b4826]
- Updated dependencies [98094c3]
- Updated dependencies [3f14de9]
- Updated dependencies [6aaf0dc]
- Updated dependencies [ff586ee]
- Updated dependencies [f151e6a]
- Updated dependencies [b03622e]
- Updated dependencies [59a9656]
- Updated dependencies [e01bb6f]
- Updated dependencies [81a0d18]
- Updated dependencies [957933f]
- Updated dependencies [2d841de]
- Updated dependencies [6321c2e]
- Updated dependencies [f3f09d5]
  - @danielsimonjr/mathts-expression@0.15.0
  - @danielsimonjr/mathts-core@0.31.0

## 0.2.2

### Patch Changes

- Updated dependencies [3b2ffe6]
- Updated dependencies [ba1fdea]
- Updated dependencies [33acba1]
- Updated dependencies [789a41a]
- Updated dependencies [3b2ffe6]
- Updated dependencies [b866b34]
- Updated dependencies [789a41a]
- Updated dependencies [3b2ffe6]
- Updated dependencies [3b2ffe6]
- Updated dependencies [c12439a]
- Updated dependencies [6c87a8b]
- Updated dependencies [b866b34]
- Updated dependencies [89f1ec7]
- Updated dependencies [a7c47d4]
- Updated dependencies [3b2ffe6]
- Updated dependencies [a7c47d4]
- Updated dependencies [ba1fdea]
- Updated dependencies [b866b34]
  - @danielsimonjr/mathts-core@0.30.0
  - @danielsimonjr/mathts-expression@0.14.2

## 0.2.1

### Patch Changes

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
- Updated dependencies [d21f9cc]
- Updated dependencies [aa18779]
- Updated dependencies [3929108]
- Updated dependencies [404e8a4]
- Updated dependencies [db3f34f]
  - @danielsimonjr/mathts-core@0.29.0
  - @danielsimonjr/mathts-expression@0.14.1

## 0.2.0

### Minor Changes

- b95de8a: **Breaking:** Node 20 is dropped (`engines.node` >=22.12); packed-consumer contract (#886, #888, #890, #893, #905, #912, #914, #916, #930).
  
  Every package sets `engines.node` to `>=22.12`, and CI tests 22.x and 24.x.
  
  Every `exports` entry gains a `default` condition equal to `import`, so `require()` of the ES build works at run time on Node >= 22.12 (`mathts-wasm` has top-level await and stays import-only). Node 22.12 prints an `ExperimentalWarning` for it; 22.13 and later do not. On Node 22.11 and earlier, `require()` reports `ERR_REQUIRE_ESM`; use `import()`. TypeScript accepts the `require()` of these packages from CommonJS under `moduleResolution: nodenext`; `node16` reports TS1471. Issue #736 closed docs-only because its acceptance allowed documenting ESM-only; the `default` condition is the `require(esm)` fix.
  
  Published `.d.ts` files name no Node, workerpool, DOM or WebGPU global, so strict `tsc` with no `@types/node` passes. The `mathts-gpu` handle types are the WebGPU global types when the consumer has them, and interfaces of the package when it has not. `mathts-workerpool` ships a `browser` build (the worker is one classic script), so a bundler pulls no Node builtin into `mathts-compat`. README code fences carry a runtime tag. `functions/evaluate` is not a size saving; use `mathts-expression` for a small bundle.

### Patch Changes

- Updated dependencies [2635bbb]
- Updated dependencies [aa76758]
- Updated dependencies [69f09cc]
- Updated dependencies [799b0fe]
- Updated dependencies [50c506c]
- Updated dependencies [b95de8a]
  - @danielsimonjr/mathts-core@0.28.0
  - @danielsimonjr/mathts-expression@0.14.0

## 0.1.35

### Patch Changes

- fd3cbef: Ship default-wired `parse`, `evaluate`, and one-argument `compileExpression` on the focused parser/evaluator packages so README samples run without the functions barrel.
- a07bf29: Packaging P2 (dogfood G29): ship LICENSE in tarballs, homepage/bugs links, `exports['./package.json']`, honest `sideEffects`, JS source maps from tsdown, and workerpool types that typecheck without `@types/node` (via updated `@danielsimonjr/workerpool` patch).
- Updated dependencies [ef236dc]
- Updated dependencies [adcebad]
- Updated dependencies [17f64da]
- Updated dependencies [b5f036d]
- Updated dependencies [6c0194b]
- Updated dependencies [7247de3]
- Updated dependencies [e7939a7]
- Updated dependencies [fd3cbef]
- Updated dependencies [a07bf29]
- Updated dependencies [064c834]
- Updated dependencies [ca97716]
  - @danielsimonjr/mathts-core@0.27.0
  - @danielsimonjr/mathts-expression@0.13.0

## 0.1.34

### Patch Changes

- Updated dependencies [2f73d66]
  - @danielsimonjr/mathts-core@0.26.0
  - @danielsimonjr/mathts-expression@0.12.7

## 0.1.33

### Patch Changes

- Updated dependencies [42f3c97]
  - @danielsimonjr/mathts-core@0.25.0
  - @danielsimonjr/mathts-expression@0.12.5

## 0.1.32

### Patch Changes

- Updated dependencies [e7a003e]
  - @danielsimonjr/mathts-core@0.24.0
  - @danielsimonjr/mathts-expression@0.12.4

## 0.1.31

### Patch Changes

- Updated dependencies [3628d5a]
  - @danielsimonjr/mathts-core@0.23.0
  - @danielsimonjr/mathts-expression@0.12.3

## 0.1.30

### Patch Changes

- Updated dependencies [09b4dde]
- Updated dependencies [ac4212b]
- Updated dependencies [2a6c91d]
- Updated dependencies [0de3d7a]
- Updated dependencies [2fd73e8]
  - @danielsimonjr/mathts-core@0.22.0
  - @danielsimonjr/mathts-expression@0.12.2

## 0.1.29

### Patch Changes

- Updated dependencies [78f8a1c]
- Updated dependencies [78f8a1c]
  - @danielsimonjr/mathts-core@0.21.1
  - @danielsimonjr/mathts-expression@0.12.0

## 0.1.28

### Patch Changes

- Updated dependencies [3652c57]
  - @danielsimonjr/mathts-core@0.21.0
  - @danielsimonjr/mathts-expression@0.11.1

## 0.1.27

### Patch Changes

- 45d691e: Drop the unused `typed-function` dependency (upstream 4.x was never imported by these re-export packages).
- b1bdef8: Replace `export type *` barrels with named type re-exports (tree-sitter-typescript 0.23.2) and drop `@inline` on private AssemblyScript sort helpers so `repo-tools clones` reports `parseErrors=0`.
- Updated dependencies [5ec27a9]
- Updated dependencies [71f8c3c]
- Updated dependencies [9f5a065]
- Updated dependencies [45d691e]
- Updated dependencies [83d8074]
- Updated dependencies [d7daec0]
- Updated dependencies [4594b6c]
- Updated dependencies [540691c]
- Updated dependencies [dc47a4b]
- Updated dependencies [af7733a]
- Updated dependencies [19c4ba7]
- Updated dependencies [11c4559]
- Updated dependencies [49a347a]
- Updated dependencies [48becfb]
- Updated dependencies [a6cf17a]
- Updated dependencies [cdec291]
- Updated dependencies [6e7532e]
- Updated dependencies [2fd47ee]
- Updated dependencies [9009676]
- Updated dependencies [b1bdef8]
- Updated dependencies [b2a24a0]
- Updated dependencies [1f52df2]
- Updated dependencies [2fd47ee]
- Updated dependencies [da5e661]
  - @danielsimonjr/mathts-expression@0.11.0
  - @danielsimonjr/mathts-core@0.20.0

## 0.1.26

### Patch Changes

- Updated dependencies [61426de]
  - @danielsimonjr/mathts-core@0.19.0
  - @danielsimonjr/mathts-expression@0.10.3

## 0.1.25

### Patch Changes

- Updated dependencies [15adc89]
  - @danielsimonjr/mathts-core@0.18.0
  - @danielsimonjr/mathts-expression@0.10.2

## 0.1.24

### Patch Changes

- Updated dependencies [f31f5ee]
  - @danielsimonjr/mathts-core@0.17.0
  - @danielsimonjr/mathts-expression@0.10.1

## 0.1.23

### Patch Changes

- Updated dependencies [75416dc]
  - @danielsimonjr/mathts-expression@0.10.0

## 0.1.22

### Patch Changes

- Updated dependencies [6e751af]
- Updated dependencies [5b7ca6d]
  - @danielsimonjr/mathts-expression@0.9.0
  - @danielsimonjr/mathts-core@0.16.0

## 0.1.21

### Patch Changes

- a13ce7e: The published `.d.ts` files now carry explicit `.js` extensions on relative imports, so a consumer on `moduleResolution` `node16` or `nodenext` can use them.
  
  Declaration emit runs under `module`/`moduleResolution` `nodenext` (`tsconfig.dts.base.json`). `tsc` copies a relative specifier into the `.d.ts` verbatim and synthesises one for an inferred type, so the emit mode is what decides whether the extension is there. An extensionless relative import in `src` is now a build error instead of a silent consumer break. A NodeNext consumer type check of the packed tarballs reported 60 errors before this change (53 TS2834, 7 TS2709) and reports 0 after it.
  
  `@danielsimonjr/mathts-functions` also imports `Decimal` and `Complex` as named exports of `decimal.js` and `complex.js`. NodeNext resolves those two packages as CommonJS, where the default export is a namespace and not usable as a type (TS2709).
- Updated dependencies [a13ce7e]
  - @danielsimonjr/mathts-core@0.15.4
  - @danielsimonjr/mathts-expression@0.8.1

## 0.1.20

### Patch Changes

- Updated dependencies [57c8ffd]
- Updated dependencies [57c8ffd]
  - @danielsimonjr/mathts-core@0.15.0
  - @danielsimonjr/mathts-expression@0.8.0

## 0.1.18

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.13.0
  - @danielsimonjr/mathts-expression@0.6.7

## 0.1.17

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.12.0
  - @danielsimonjr/mathts-expression@0.6.6

## 0.1.16

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.11.0
  - @danielsimonjr/mathts-expression@0.6.5

## 0.1.15

### Patch Changes

- Updated dependencies [000679d]
  - @danielsimonjr/mathts-core@0.10.0
  - @danielsimonjr/mathts-expression@0.6.4

## 0.1.14

### Patch Changes

- Updated dependencies [397493e]
  - @danielsimonjr/mathts-core@0.9.0
  - @danielsimonjr/mathts-expression@0.6.3

## 0.1.13

### Patch Changes

- Updated dependencies [a726fd7]
  - @danielsimonjr/mathts-core@0.8.0
  - @danielsimonjr/mathts-expression@0.6.2

## 0.1.12

### Patch Changes

- Updated dependencies [b8bf018]
  - @danielsimonjr/mathts-core@0.7.0
  - @danielsimonjr/mathts-expression@0.6.1

## 0.1.11

### Patch Changes

- Updated dependencies [fd3e417]
  - @danielsimonjr/mathts-expression@0.6.0

## 0.1.10

### Patch Changes

- Updated dependencies [cb4bebf]
- Updated dependencies [a5b5af6]
  - @danielsimonjr/mathts-core@0.6.0
  - @danielsimonjr/mathts-expression@0.5.3

## 0.1.9

### Patch Changes

- Updated dependencies [598e72d]
- Updated dependencies [ce8f929]
  - @danielsimonjr/mathts-expression@0.5.0

## 0.1.8

### Patch Changes

- Updated dependencies [779fcde]
  - @danielsimonjr/mathts-core@0.5.0
  - @danielsimonjr/mathts-expression@0.4.5

## 0.1.7

### Patch Changes

- Updated dependencies [5611a77]
- Updated dependencies [25b80ed]
- Updated dependencies [d27e0a5]
- Updated dependencies [82bb0b1]
  - @danielsimonjr/mathts-core@0.4.0
  - @danielsimonjr/mathts-expression@0.4.3

## 0.1.6

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.3.0
  - @danielsimonjr/mathts-expression@0.4.2

## 0.1.5

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.2.0
  - @danielsimonjr/mathts-expression@0.4.1

## 0.1.4

### Patch Changes

- Fix stale `@danielsimonjr/mathts-expression` dependency range (`^0.2.4` → `^0.4.0`) so the re-export ships the current expression package.

## 0.1.3

### Patch Changes

- Switch inter-package dependencies from exact pins to caret (`^`) ranges so compatible patch releases of MathTS packages propagate without a full-tree republish.

## 0.1.2

### Patch Changes

- Matched-set repin to `@danielsimonjr/mathts-core@0.1.4` (adds BigNumber `toBinary`/`toOctal`/`toHexadecimal`) and updated internal pins.

## 0.1.1

### Patch Changes

- Also re-export `createParser` (the `math.parser()` instance factory), now that `@danielsimonjr/mathts-expression@0.2.2` exposes it from its public entry. Re-pinned the expression dependency to `0.2.2`.

## 0.1.0

### Minor Changes

- Initial release. Exposes the MathTS parser as a focused package that re-exports
  the parser surface from `@danielsimonjr/mathts-expression`: the `parse` function
  factory (`createParse`), the `Parser` class factory (`createParserClass`), the
  AST node constructors produced by parsing, and the operator/keyword metadata the
  parser relies on, plus the associated TypeScript types. The implementation is not
  duplicated — it is re-exported — so the parser stays in lockstep with
  `expression` (pinned to `0.2.1`).
