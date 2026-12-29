# @danielsimonjr/mathts-workbook

## 0.10.0

### Minor Changes

- aff7285: New version 1 workbooks default to MDZ. Use an explicit `.mtsw` path or set `MATHTS_WORKBOOK_DEFAULT_FORMAT=mtsw` before startup to keep creating YAML. Existing files retain their format and version 2 requires YAML. Review archive source before granting execution permission.
  
  Reject malformed YAML before opening a partial workbook. Improve keyboard focus, screen reader feedback, chart data access and backend diagnostics. Export the visible dependency graph as SVG from the Graph tab. Preserve source files during export and add stable Jupyter 4.5 cell IDs.

### Patch Changes

- db33d88: Speed up workbook previews and saves, expression evaluation, numeric kernels and WebAssembly operations. Preserve saved edits, dependency values and numeric behavior when reusing cached results.
- Updated dependencies [db33d88]
  - @danielsimonjr/mathts-core@0.33.4
  - @danielsimonjr/mathts-expression@0.16.2
  - @danielsimonjr/mathts-functions@0.94.3

## 0.9.0

### Minor Changes

- Add version 2.0 YAML workbooks with tensor, import and export cells. Workbench adds cached scientific rendering, scene builders, additional export formats and execution controls. Existing version 1.0 workbooks and MDZ archives retain their original format.

## 0.8.0

### Minor Changes

- 700c8f0: Open, inspect, edit and save MDZ workbooks through the Node API, CLI and JSON-RPC sessions. Choose MDZ explicitly for new files. MDZ reads and previews stay offline and execution requires consent. Existing YAML workbooks keep their format. The CLI envelope adds format and file identity information in version 1.1. Save As and imports require new destinations, and stale in-place writes fail safely.
- 3dac977: Add static MDZ distribution with `mtsw pack`, `mtsw export --format mdz`, `mtsw extract`, and the byte-oriented `packWorkbook` and `extractWorkbook` APIs. Transfer preserves the original YAML including comments and cached data. No cells run during transfer.

### Patch Changes

- 7743e03: Keep formatted JSON output for timed CLI runs while preserving typed results on disk. Protect source annotations during edits, preserve unchanged YAML and existing file permissions, and handle Windows filename casing and interrupted saves.
- Updated dependencies [382ed92]
  - @danielsimonjr/mathts-core@0.33.3
  - @danielsimonjr/mathts-functions@0.94.2

## 0.7.1

### Patch Changes

- Updated dependencies [f1895d0]
- Updated dependencies [f118aa3]
  - @danielsimonjr/mathts-functions@0.94.0
  - @danielsimonjr/mathts-lean@0.1.2
  - @danielsimonjr/mathts-plot@0.6.2

## 0.7.0

### Minor Changes

- d05cee9: Preview Lean export and local replay for standalone arithmetic equalities when the optional Lean peer is available. Ordinary workbook export needs no compiler or additional package.

### Patch Changes

- 7349cc7: Reject cycles and missing dependencies before running cells in a directly constructed workbook, including targeted reports.
- Updated dependencies [0e243a8]
- Updated dependencies [0513456]
- Updated dependencies [ee84e28]
- Updated dependencies [ee84e28]
- Updated dependencies [cf03d7a]
- Updated dependencies [ee84e28]
- Updated dependencies [245220b]
- Updated dependencies [cb88b95]
- Updated dependencies [83cd12b]
- Updated dependencies [bce1602]
- Updated dependencies [ee84e28]
- Updated dependencies [ee84e28]
- Updated dependencies [0513456]
- Updated dependencies [dff26e9]
- Updated dependencies [c76e912]
  - @danielsimonjr/mathts-functions@0.93.0
  - @danielsimonjr/mathts-core@0.33.2
  - @danielsimonjr/mathts-lean@0.1.1
  - @danielsimonjr/mathts-plot@0.6.1

## 0.6.8

### Patch Changes

- e95ab07: Walk workbook dependency cycles without growing the call stack on long rings.
- Updated dependencies [dc30724]
- Updated dependencies [ddceace]
- Updated dependencies [412a217]
- Updated dependencies [6818948]
- Updated dependencies [ebbc3bb]
- Updated dependencies [67906e4]
- Updated dependencies [4eb63b5]
- Updated dependencies [f9c36c7]
- Updated dependencies [2a004fc]
- Updated dependencies [fa9883a]
- Updated dependencies [6b248ff]
- Updated dependencies [0e77453]
- Updated dependencies [127063e]
- Updated dependencies [dc30724]
- Updated dependencies [d4b43d5]
  - @danielsimonjr/mathts-functions@0.92.2
  - @danielsimonjr/mathts-core@0.33.1
  - @danielsimonjr/mathts-expression@0.16.1

## 0.6.7

### Patch Changes

- Updated dependencies [903097d]
- Updated dependencies [f037dfb]
- Updated dependencies [b6c1673]
- Updated dependencies [134ff20]
- Updated dependencies [903097d]
- Updated dependencies [134ff20]
- Updated dependencies [9956377]
- Updated dependencies [7e29a12]
- Updated dependencies [f1eaf4b]
- Updated dependencies [7e29a12]
- Updated dependencies [7655496]
- Updated dependencies [99382a8]
- Updated dependencies [903097d]
- Updated dependencies [829878a]
- Updated dependencies [b6c1673]
- Updated dependencies [829878a]
- Updated dependencies [7655496]
- Updated dependencies [7e29a12]
- Updated dependencies [7e29a12]
- Updated dependencies [9956377]
- Updated dependencies [7655496]
- Updated dependencies [2c578bc]
- Updated dependencies [9956377]
- Updated dependencies [8086028]
- Updated dependencies [a18eac6]
- Updated dependencies [1bf890c]
- Updated dependencies [7655496]
- Updated dependencies [8086028]
- Updated dependencies [7d585e7]
- Updated dependencies [b6c1673]
- Updated dependencies [829878a]
- Updated dependencies [903097d]
- Updated dependencies [8086028]
- Updated dependencies [b6c1673]
- Updated dependencies [903097d]
- Updated dependencies [7e29a12]
- Updated dependencies [8cfdc7a]
- Updated dependencies [e4f4f4e]
- Updated dependencies [9956377]
- Updated dependencies [134ff20]
- Updated dependencies [b6c1673]
- Updated dependencies [9956377]
- Updated dependencies [134ff20]
- Updated dependencies [8086028]
- Updated dependencies [903097d]
- Updated dependencies [9956377]
- Updated dependencies [134ff20]
- Updated dependencies [903097d]
- Updated dependencies [134ff20]
- Updated dependencies [903097d]
- Updated dependencies [1ad14ff]
- Updated dependencies [903097d]
- Updated dependencies [134ff20]
- Updated dependencies [9956377]
- Updated dependencies [8cfdc7a]
- Updated dependencies [a18eac6]
- Updated dependencies [9956377]
- Updated dependencies [903097d]
- Updated dependencies [8cfdc7a]
- Updated dependencies [134ff20]
- Updated dependencies [829878a]
- Updated dependencies [9956377]
- Updated dependencies [b8a116c]
- Updated dependencies [134ff20]
- Updated dependencies [7b7ae0e]
- Updated dependencies [7e29a12]
- Updated dependencies [7655496]
- Updated dependencies [134ff20]
- Updated dependencies [829878a]
- Updated dependencies [9956377]
- Updated dependencies [23e73b6]
- Updated dependencies [9956377]
- Updated dependencies [134ff20]
- Updated dependencies [8086028]
- Updated dependencies [a7b03ba]
- Updated dependencies [9956377]
- Updated dependencies [7e29a12]
- Updated dependencies [8cfdc7a]
- Updated dependencies [829878a]
- Updated dependencies [b6c1673]
- Updated dependencies [134ff20]
- Updated dependencies [a18eac6]
- Updated dependencies [7e29a12]
- Updated dependencies [3daae79]
- Updated dependencies [8334a0a]
- Updated dependencies [5dd9362]
- Updated dependencies [134ff20]
- Updated dependencies [a18eac6]
- Updated dependencies [829878a]
- Updated dependencies [7655496]
- Updated dependencies [8086028]
- Updated dependencies [7d585e7]
- Updated dependencies [cd764a6]
- Updated dependencies [7655496]
- Updated dependencies [829878a]
- Updated dependencies [134ff20]
- Updated dependencies [134ff20]
- Updated dependencies [a18eac6]
- Updated dependencies [829878a]
- Updated dependencies [134ff20]
- Updated dependencies [9956377]
- Updated dependencies [134ff20]
- Updated dependencies [9956377]
- Updated dependencies [b6c1673]
- Updated dependencies [134ff20]
- Updated dependencies [be5af3d]
- Updated dependencies [134ff20]
- Updated dependencies [8086028]
- Updated dependencies [8086028]
- Updated dependencies [8086028]
- Updated dependencies [cf3396a]
- Updated dependencies [9956377]
- Updated dependencies [9956377]
- Updated dependencies [b6c1673]
- Updated dependencies [9956377]
- Updated dependencies [7d585e7]
- Updated dependencies [134ff20]
- Updated dependencies [7655496]
- Updated dependencies [9956377]
- Updated dependencies [903097d]
- Updated dependencies [9956377]
- Updated dependencies [134ff20]
- Updated dependencies [8cfdc7a]
  - @danielsimonjr/mathts-functions@0.92.0
  - @danielsimonjr/mathts-expression@0.16.0
  - @danielsimonjr/mathts-core@0.33.0
  - @danielsimonjr/mathts-plot@0.6.0

## 0.6.6

### Patch Changes

- Updated dependencies [d45bbbe]
- Updated dependencies [168eddb]
- Updated dependencies [9bada1e]
- Updated dependencies [c1d3ed6]
- Updated dependencies [8a94522]
- Updated dependencies [364c1c4]
- Updated dependencies [525734a]
- Updated dependencies [6eac9f6]
- Updated dependencies [be27f48]
- Updated dependencies [c67bc98]
- Updated dependencies [74fbe05]
- Updated dependencies [7097e36]
- Updated dependencies [ba6718d]
- Updated dependencies [50d2ca4]
  - @danielsimonjr/mathts-functions@0.91.0
  - @danielsimonjr/mathts-core@0.32.0
  - @danielsimonjr/mathts-plot@0.5.6
  - @danielsimonjr/mathts-expression@0.15.1

## 0.6.5

### Patch Changes

- 432a0b0: Match mathjs 15.3.0 `toTex` unit names and boolean-operator spacing on the compat instance (#1577, #1578).
  
  Compat wraps parse output with a thin `toTex` adapter: `Unit.UNITS` / `isValuelessUnit` follow the mathjs 15.3.0 oracle (not core's wider table), bare unit symbols honor the `math[name] === undefined` guard, and boolean operators join with no space (`true\wedgefalse`, `\negtrue`, `true\veebarfalse`). Native MathTS expression output is unchanged.
  
  **Native bug (good idea):** `VERSION` in `core` / `plot` / `workbook` is a tsdown `__PKG_VERSION__` define. Bun `docs:functions` can still evaluate `src/` (root tsconfig `paths`), where the identifier was undefined and the pre-commit hook aborted. Source execution now reads the same global the bun-test preload already sets, and `docs:functions` injects `--define`.
- Updated dependencies [2bcf965]
- Updated dependencies [1db8f5a]
- Updated dependencies [86500a9]
- Updated dependencies [b75e51c]
- Updated dependencies [8c87b43]
- Updated dependencies [3774cae]
- Updated dependencies [1620594]
- Updated dependencies [022bfe4]
- Updated dependencies [69921e3]
- Updated dependencies [20ccbf2]
- Updated dependencies [8d39d1d]
- Updated dependencies [18dc341]
- Updated dependencies [dcb0ffb]
- Updated dependencies [d42f47c]
- Updated dependencies [cf19efe]
- Updated dependencies [e0dadb0]
- Updated dependencies [dcb0ffb]
- Updated dependencies [9ab885c]
- Updated dependencies [79f310c]
- Updated dependencies [290a140]
- Updated dependencies [b5c3a08]
- Updated dependencies [ec7fd7b]
- Updated dependencies [18dc341]
- Updated dependencies [b86c8ab]
- Updated dependencies [0c49a8a]
- Updated dependencies [6161427]
- Updated dependencies [f8121e1]
- Updated dependencies [5927253]
- Updated dependencies [f207f7e]
- Updated dependencies [c6a4fa3]
- Updated dependencies [2f8db2b]
- Updated dependencies [2d841de]
- Updated dependencies [dcb0ffb]
- Updated dependencies [0b9aac1]
- Updated dependencies [e8cb640]
- Updated dependencies [29e26c0]
- Updated dependencies [0b1a495]
- Updated dependencies [a00cd83]
- Updated dependencies [98ee4a0]
- Updated dependencies [dcb0ffb]
- Updated dependencies [81a0d18]
- Updated dependencies [4849863]
- Updated dependencies [97f8195]
- Updated dependencies [f712d08]
- Updated dependencies [0c31994]
- Updated dependencies [cbd5fc1]
- Updated dependencies [aaf063e]
- Updated dependencies [78851af]
- Updated dependencies [8bda2e3]
- Updated dependencies [b6ff213]
- Updated dependencies [08c99f6]
- Updated dependencies [37dd8a8]
- Updated dependencies [2355d55]
- Updated dependencies [94adbfe]
- Updated dependencies [8900e2a]
- Updated dependencies [06c0267]
- Updated dependencies [b5b703f]
- Updated dependencies [b42cafd]
- Updated dependencies [8e10287]
- Updated dependencies [b4ecc69]
- Updated dependencies [74b1ee6]
- Updated dependencies [7b5b899]
- Updated dependencies [552e3d5]
- Updated dependencies [41819c8]
- Updated dependencies [9701fdc]
- Updated dependencies [80b5234]
- Updated dependencies [5e3dbc3]
- Updated dependencies [e14eec8]
- Updated dependencies [3c9486e]
- Updated dependencies [bbb98f2]
- Updated dependencies [3fb1416]
- Updated dependencies [2d841de]
- Updated dependencies [714ec07]
- Updated dependencies [df5970b]
- Updated dependencies [ebc2851]
- Updated dependencies [c6d0432]
- Updated dependencies [fedf505]
- Updated dependencies [6424bc2]
- Updated dependencies [c4d21a3]
- Updated dependencies [e4692dd]
- Updated dependencies [9273d01]
- Updated dependencies [6a9b521]
- Updated dependencies [fee64b5]
- Updated dependencies [c8d9c9a]
- Updated dependencies [88ef130]
- Updated dependencies [60c5d29]
- Updated dependencies [977395b]
- Updated dependencies [8d59fe9]
- Updated dependencies [7f076f4]
- Updated dependencies [26a1d1d]
- Updated dependencies [7af1b31]
- Updated dependencies [06d6041]
- Updated dependencies [b7745a5]
- Updated dependencies [432a0b0]
- Updated dependencies [7e9dd64]
- Updated dependencies [d1d604c]
- Updated dependencies [0101773]
- Updated dependencies [bbb4f53]
- Updated dependencies [1a810ee]
- Updated dependencies [3752674]
- Updated dependencies [efeb410]
- Updated dependencies [6868b57]
- Updated dependencies [b778195]
- Updated dependencies [dcb0ffb]
- Updated dependencies [b03622e]
- Updated dependencies [1c7c327]
- Updated dependencies [c77aae6]
- Updated dependencies [579ffbb]
- Updated dependencies [a20fd3d]
- Updated dependencies [b7de0d6]
- Updated dependencies [38cfbce]
- Updated dependencies [1c7c327]
- Updated dependencies [d61f604]
- Updated dependencies [faf8abb]
- Updated dependencies [6809679]
- Updated dependencies [0e4815f]
- Updated dependencies [01620eb]
- Updated dependencies [c3ac7b9]
- Updated dependencies [7dd41b6]
- Updated dependencies [f336a14]
- Updated dependencies [0f77acd]
- Updated dependencies [70fab7b]
- Updated dependencies [9f52410]
- Updated dependencies [88f1d5d]
- Updated dependencies [2fd4fd1]
- Updated dependencies [bfa8c78]
- Updated dependencies [4a59148]
- Updated dependencies [ab0c97c]
- Updated dependencies [c102550]
- Updated dependencies [7f11480]
- Updated dependencies [216a765]
- Updated dependencies [72a9891]
- Updated dependencies [6b9bbba]
- Updated dependencies [4f3138b]
- Updated dependencies [7d8e919]
- Updated dependencies [12aa276]
- Updated dependencies [ed68463]
- Updated dependencies [be029e0]
- Updated dependencies [892fd69]
- Updated dependencies [2d841de]
- Updated dependencies [e6f5401]
- Updated dependencies [64c0cec]
- Updated dependencies [d3b4826]
- Updated dependencies [98094c3]
- Updated dependencies [c7a8db6]
- Updated dependencies [9701fdc]
- Updated dependencies [7e9dd64]
- Updated dependencies [c5c2b99]
- Updated dependencies [3f14de9]
- Updated dependencies [dcb0ffb]
- Updated dependencies [2c6a1d4]
- Updated dependencies [5c2fccb]
- Updated dependencies [6aaf0dc]
- Updated dependencies [ad7714c]
- Updated dependencies [5abe71e]
- Updated dependencies [f1fa5ef]
- Updated dependencies [b425364]
- Updated dependencies [de5aa01]
- Updated dependencies [8be374c]
- Updated dependencies [9fb456a]
- Updated dependencies [2bd5665]
- Updated dependencies [ff586ee]
- Updated dependencies [e09df7e]
- Updated dependencies [5a68eda]
- Updated dependencies [f151e6a]
- Updated dependencies [5307163]
- Updated dependencies [2b22295]
- Updated dependencies [884b66d]
- Updated dependencies [76f7a5b]
- Updated dependencies [93c6821]
- Updated dependencies [a37e89c]
- Updated dependencies [195bc6e]
- Updated dependencies [ced6896]
- Updated dependencies [d433ff8]
- Updated dependencies [376a32c]
- Updated dependencies [b03622e]
- Updated dependencies [ad8bcea]
- Updated dependencies [cdd3eaa]
- Updated dependencies [d09a796]
- Updated dependencies [dcb0ffb]
- Updated dependencies [59a9656]
- Updated dependencies [dcb0ffb]
- Updated dependencies [4204569]
- Updated dependencies [79f310c]
- Updated dependencies [898069d]
- Updated dependencies [e01bb6f]
- Updated dependencies [e8ca6d4]
- Updated dependencies [e669b15]
- Updated dependencies [81a0d18]
- Updated dependencies [dcb0ffb]
- Updated dependencies [dcb0ffb]
- Updated dependencies [38990ad]
- Updated dependencies [03bed3f]
- Updated dependencies [b089126]
- Updated dependencies [957933f]
- Updated dependencies [e3c8bbc]
- Updated dependencies [ceed46f]
- Updated dependencies [2ea38f4]
- Updated dependencies [a0da535]
- Updated dependencies [2d841de]
- Updated dependencies [b6ac8bc]
- Updated dependencies [3256ccd]
- Updated dependencies [e3bf75d]
- Updated dependencies [6321c2e]
- Updated dependencies [80243cb]
- Updated dependencies [f3f09d5]
- Updated dependencies [75b9cf7]
- Updated dependencies [c345284]
  - @danielsimonjr/mathts-functions@0.90.0
  - @danielsimonjr/mathts-expression@0.15.0
  - @danielsimonjr/mathts-core@0.31.0
  - @danielsimonjr/mathts-plot@0.5.5

## 0.6.4

### Patch Changes

- 7704089: Publish the source changes that were missing from the previous npm versions so that the runtime dependencies expose the contracts used by the functions bundle. Compute determinants, means, and covariances without premature overflow. Apply instance precision to BigNumber arithmetic, simplify exact radical identities before numerical approximation, and clarify errors for untracked autodiff operands.
- Updated dependencies [7704089]
  - @danielsimonjr/mathts-core@0.30.1
  - @danielsimonjr/mathts-expression@0.14.3
  - @danielsimonjr/mathts-functions@0.89.1
  - @danielsimonjr/mathts-plot@0.5.4

## 0.6.3

### Patch Changes

- Updated dependencies [90ff360]
- Updated dependencies [576726b]
- Updated dependencies [04df2cc]
- Updated dependencies [576726b]
- Updated dependencies [884eada]
- Updated dependencies [576726b]
- Updated dependencies [576726b]
- Updated dependencies [0c124c0]
- Updated dependencies [576726b]
- Updated dependencies [67c9b6f]
- Updated dependencies [291a3e9]
- Updated dependencies [291a3e9]
- Updated dependencies [90ff360]
- Updated dependencies [576726b]
  - @danielsimonjr/mathts-functions@0.89.0
  - @danielsimonjr/mathts-plot@0.5.3

## 0.6.2

### Patch Changes

- Updated dependencies [8879eea]
- Updated dependencies [9cda207]
- Updated dependencies [a7c47d4]
- Updated dependencies [44d5dd0]
- Updated dependencies [b866b34]
- Updated dependencies [a5bc409]
- Updated dependencies [3b2ffe6]
- Updated dependencies [9cda207]
- Updated dependencies [9cda207]
- Updated dependencies [ba1fdea]
- Updated dependencies [2df36db]
- Updated dependencies [33acba1]
- Updated dependencies [c12439a]
- Updated dependencies [a5bc409]
- Updated dependencies [c12439a]
- Updated dependencies [789a41a]
- Updated dependencies [f4df499]
- Updated dependencies [2df36db]
- Updated dependencies [8879eea]
- Updated dependencies [3b2ffe6]
- Updated dependencies [33acba1]
- Updated dependencies [f4df499]
- Updated dependencies [b866b34]
- Updated dependencies [6c87a8b]
- Updated dependencies [44d5dd0]
- Updated dependencies [789a41a]
- Updated dependencies [44d5dd0]
- Updated dependencies [a50902c]
- Updated dependencies [789a41a]
- Updated dependencies [a50902c]
- Updated dependencies [a50902c]
- Updated dependencies [4966096]
- Updated dependencies [44d5dd0]
- Updated dependencies [8879eea]
- Updated dependencies [89f1ec7]
- Updated dependencies [c12439a]
- Updated dependencies [789a41a]
- Updated dependencies [aaa52d3]
- Updated dependencies [a7c47d4]
- Updated dependencies [3b2ffe6]
- Updated dependencies [a50902c]
- Updated dependencies [3b2ffe6]
- Updated dependencies [a50902c]
- Updated dependencies [3b2ffe6]
- Updated dependencies [8879eea]
- Updated dependencies [aaa52d3]
- Updated dependencies [4966096]
- Updated dependencies [44d5dd0]
- Updated dependencies [6c87a8b]
- Updated dependencies [a50902c]
- Updated dependencies [a50902c]
- Updated dependencies [a5bc409]
- Updated dependencies [9cda207]
- Updated dependencies [8879eea]
- Updated dependencies [a5bc409]
- Updated dependencies [2df36db]
- Updated dependencies [c12439a]
- Updated dependencies [c12439a]
- Updated dependencies [6c87a8b]
- Updated dependencies [44d5dd0]
- Updated dependencies [8879eea]
- Updated dependencies [a5bc409]
- Updated dependencies [ba1fdea]
- Updated dependencies [a5bc409]
- Updated dependencies [b866b34]
- Updated dependencies [6c87a8b]
- Updated dependencies [aaa52d3]
- Updated dependencies [b866b34]
- Updated dependencies [89f1ec7]
- Updated dependencies [33acba1]
- Updated dependencies [c12439a]
- Updated dependencies [8879eea]
- Updated dependencies [33acba1]
- Updated dependencies [89f1ec7]
- Updated dependencies [44d5dd0]
- Updated dependencies [a7c47d4]
- Updated dependencies [f4df499]
- Updated dependencies [3b2ffe6]
- Updated dependencies [2df36db]
- Updated dependencies [6c87a8b]
- Updated dependencies [c12439a]
- Updated dependencies [44d5dd0]
- Updated dependencies [2df36db]
- Updated dependencies [a7c47d4]
- Updated dependencies [ba1fdea]
- Updated dependencies [4966096]
- Updated dependencies [33acba1]
- Updated dependencies [b866b34]
  - @danielsimonjr/mathts-functions@0.88.0
  - @danielsimonjr/mathts-core@0.30.0
  - @danielsimonjr/mathts-expression@0.14.2
  - @danielsimonjr/mathts-plot@0.5.2

## 0.6.1

### Patch Changes

- Updated dependencies [a0945d9]
- Updated dependencies [f97d51c]
- Updated dependencies [354d57b]
- Updated dependencies [c0222fa]
- Updated dependencies [5b09394]
- Updated dependencies [6b4e603]
- Updated dependencies [c5ea0d7]
- Updated dependencies [fe2cf32]
- Updated dependencies [f1a4b33]
- Updated dependencies [b1977e7]
- Updated dependencies [e233385]
- Updated dependencies [03b5d7a]
- Updated dependencies [1dec729]
- Updated dependencies [d297c16]
- Updated dependencies [ab37729]
- Updated dependencies [52f96d8]
- Updated dependencies [fbc5277]
- Updated dependencies [f88c4bc]
- Updated dependencies [4c361f5]
- Updated dependencies [3f8840c]
- Updated dependencies [4304ad1]
- Updated dependencies [e6c3657]
- Updated dependencies [f0d9581]
- Updated dependencies [d9f3a33]
- Updated dependencies [cb23b66]
- Updated dependencies [0c85f33]
- Updated dependencies [01765bf]
- Updated dependencies [90a75f9]
- Updated dependencies [00c530e]
- Updated dependencies [0c85f33]
- Updated dependencies [9f8cbaf]
- Updated dependencies [5b284e3]
- Updated dependencies [d8b3c68]
- Updated dependencies [f7a4aa7]
- Updated dependencies [c4ddb8c]
- Updated dependencies [b473e94]
- Updated dependencies [1629b29]
- Updated dependencies [64c9721]
- Updated dependencies [680d90a]
- Updated dependencies [0e2cfea]
- Updated dependencies [67b7cbb]
- Updated dependencies [2771df1]
- Updated dependencies [7975f0b]
- Updated dependencies [b2a29c7]
- Updated dependencies [d0a18ca]
- Updated dependencies [00d8732]
- Updated dependencies [a41228f]
- Updated dependencies [852f6e2]
- Updated dependencies [4312c30]
- Updated dependencies [e08d7df]
- Updated dependencies [9a720bf]
- Updated dependencies [56e8b0f]
- Updated dependencies [1906ed4]
- Updated dependencies [ba3a7bb]
- Updated dependencies [a5a8eff]
- Updated dependencies [3e089aa]
- Updated dependencies [d21f9cc]
- Updated dependencies [3eadf13]
- Updated dependencies [8e50670]
- Updated dependencies [4467c8a]
- Updated dependencies [5ba5401]
- Updated dependencies [dd3cb3b]
- Updated dependencies [aa18779]
- Updated dependencies [a593d34]
- Updated dependencies [3929108]
- Updated dependencies [b799410]
- Updated dependencies [d05f7f4]
- Updated dependencies [4cb2099]
- Updated dependencies [64e1e93]
- Updated dependencies [404e8a4]
- Updated dependencies [073ec8b]
- Updated dependencies [2165c36]
- Updated dependencies [bf0c777]
- Updated dependencies [29cc252]
- Updated dependencies [0c767ba]
- Updated dependencies [db3f34f]
- Updated dependencies [d2b506e]
  - @danielsimonjr/mathts-functions@0.87.0
  - @danielsimonjr/mathts-core@0.29.0
  - @danielsimonjr/mathts-expression@0.14.1
  - @danielsimonjr/mathts-plot@0.5.1

## 0.6.0

### Minor Changes

- b95de8a: **Breaking:** Node 20 is dropped (`engines.node` >=22.12); packed-consumer contract (#886, #888, #890, #893, #905, #912, #914, #916, #930).
  
  Every package sets `engines.node` to `>=22.12`, and CI tests 22.x and 24.x.
  
  Every `exports` entry gains a `default` condition equal to `import`, so `require()` of the ES build works at run time on Node >= 22.12 (`mathts-wasm` has top-level await and stays import-only). Node 22.12 prints an `ExperimentalWarning` for it; 22.13 and later do not. On Node 22.11 and earlier, `require()` reports `ERR_REQUIRE_ESM`; use `import()`. TypeScript accepts the `require()` of these packages from CommonJS under `moduleResolution: nodenext`; `node16` reports TS1471. Issue #736 closed docs-only because its acceptance allowed documenting ESM-only; the `default` condition is the `require(esm)` fix.
  
  Published `.d.ts` files name no Node, workerpool, DOM or WebGPU global, so strict `tsc` with no `@types/node` passes. The `mathts-gpu` handle types are the WebGPU global types when the consumer has them, and interfaces of the package when it has not. `mathts-workerpool` ships a `browser` build (the worker is one classic script), so a bundler pulls no Node builtin into `mathts-compat`. README code fences carry a runtime tag. `functions/evaluate` is not a size saving; use `mathts-expression` for a small bundle.

### Patch Changes

- 799b0fe: Compat output matches mathjs for `toString` and scalar trig (#889, #891, #892, #737).
  
  Breaking, visible output changes:
  
  - `Fraction#toString` prints the repeating decimal (`1/3` is now `0.(3)`, `1/2` is `0.5`). `format()` still prints the ratio (`1/3`), and a whole value prints without a denominator (`format(fraction(4, 2))` is `2`, not `2/1`).
  - `Matrix#toString` (matrix package, and the compat dense and sparse matrices) prints the nested-array form through `format()`: `[[1, 2], [3, 4]]` for 2-D, nested brackets for 3-D and more. Entries use `format()`: a Fraction entry prints `1/3` and a string entry prints quoted. The sparse matrix no longer prints the `Sparse Matrix [n x m]` listing from `toString`.
  - `Complex#toString` prints `NaN` when a part is NaN and `Infinity` when a part is infinite, as mathjs does (`log(-Infinity)` prints `Infinity`).
  - The compat instance type has no string index signature: `MathInstance` is the functions namespace plus the compat members. Code that read `math[name]` as `unknown` needs a cast.
  
  Workbook cells keep the ratio form for a Fraction result (`1/3`).
  
  Compat scalar `sin`, `cos`, `tan`, `asin`, `acos`, `atan`, `sqrt`, `abs`, `exp` and `log` take a number fast path.
  
  Documented exception: `asin(NaN)`, `acos(NaN)` and `log(NaN)` return a real `NaN` (mathjs returns Complex `NaN`); the printed text is the same.
- Updated dependencies [59581d0]
- Updated dependencies [a66847e]
- Updated dependencies [9f2eefa]
- Updated dependencies [9188123]
- Updated dependencies [e422aa3]
- Updated dependencies [9f3f5d6]
- Updated dependencies [2635bbb]
- Updated dependencies [2635bbb]
- Updated dependencies [aa76758]
- Updated dependencies [531b343]
- Updated dependencies [9188123]
- Updated dependencies [efa8b4f]
- Updated dependencies [69f09cc]
- Updated dependencies [ece9539]
- Updated dependencies [a1e3395]
- Updated dependencies [799b0fe]
- Updated dependencies [cee43ac]
- Updated dependencies [f89e84d]
- Updated dependencies [2635bbb]
- Updated dependencies [203ff66]
- Updated dependencies [b5e7dd8]
- Updated dependencies [50c506c]
- Updated dependencies [b95de8a]
- Updated dependencies [9188123]
  - @danielsimonjr/mathts-functions@0.86.0
  - @danielsimonjr/mathts-core@0.28.0
  - @danielsimonjr/mathts-expression@0.14.0
  - @danielsimonjr/mathts-plot@0.5.0

## 0.5.19

### Patch Changes

- 6c0194b: Expression lexer and sandbox: `/* */` and `//` comments; `parse("1e")` and `evaluate("1e")` now throw `SyntaxError` (incomplete scientific notation); parenthesis nesting accepts 125 levels per docs; evaluate sanitizes results so host scope objects (e.g. `process`) are not returned by identity; object literals skip forbidden keys at runtime. `substitute` uses resolve + simplifyConstant with constant folding.
- a07bf29: Packaging P2 (dogfood G29): ship LICENSE in tarballs, homepage/bugs links, `exports['./package.json']`, honest `sideEffects`, JS source maps from tsdown, and workerpool types that typecheck without `@types/node` (via updated `@danielsimonjr/workerpool` patch).
- Updated dependencies [ef236dc]
- Updated dependencies [a85e335]
- Updated dependencies [adcebad]
- Updated dependencies [17f64da]
- Updated dependencies [e47134f]
- Updated dependencies [0421fec]
- Updated dependencies [b5f036d]
- Updated dependencies [e817055]
- Updated dependencies [43e2715]
- Updated dependencies [d3313ec]
- Updated dependencies [6c0194b]
- Updated dependencies [0badf5b]
- Updated dependencies [e51c0d5]
- Updated dependencies [7247de3]
- Updated dependencies [25f7ffa]
- Updated dependencies [e7939a7]
- Updated dependencies [5e692c5]
- Updated dependencies [fd3cbef]
- Updated dependencies [c4daa21]
- Updated dependencies [a07bf29]
- Updated dependencies [93c6e56]
- Updated dependencies [064c834]
- Updated dependencies [39e08ef]
- Updated dependencies [78b3b3b]
- Updated dependencies [ca97716]
- Updated dependencies [5a0b2e1]
  - @danielsimonjr/mathts-core@0.27.0
  - @danielsimonjr/mathts-functions@0.85.0
  - @danielsimonjr/mathts-expression@0.13.0
  - @danielsimonjr/mathts-plot@0.4.33

## 0.5.18

### Patch Changes

- Updated dependencies [dca8981]
  - @danielsimonjr/mathts-functions@0.84.0
  - @danielsimonjr/mathts-plot@0.4.32

## 0.5.17

### Patch Changes

- Updated dependencies [52e586e]
- Updated dependencies [2f73d66]
- Updated dependencies [ff20f7c]
- Updated dependencies [be1a7de]
  - @danielsimonjr/mathts-functions@0.83.0
  - @danielsimonjr/mathts-core@0.26.0
  - @danielsimonjr/mathts-plot@0.4.31
  - @danielsimonjr/mathts-expression@0.12.7

## 0.5.16

### Patch Changes

- Updated dependencies [7dbceb5]
  - @danielsimonjr/mathts-functions@0.82.0
  - @danielsimonjr/mathts-plot@0.4.30

## 0.5.15

### Patch Changes

- Updated dependencies [47dac0f]
- Updated dependencies [790360f]
  - @danielsimonjr/mathts-functions@0.81.0
  - @danielsimonjr/mathts-plot@0.4.29

## 0.5.14

### Patch Changes

- Updated dependencies [685a2b4]
  - @danielsimonjr/mathts-functions@0.80.0
  - @danielsimonjr/mathts-plot@0.4.28

## 0.5.13

### Patch Changes

- Updated dependencies [2c631ff]
  - @danielsimonjr/mathts-functions@0.79.0
  - @danielsimonjr/mathts-plot@0.4.27

## 0.5.12

### Patch Changes

- Updated dependencies [e898069]
  - @danielsimonjr/mathts-functions@0.78.0
  - @danielsimonjr/mathts-plot@0.4.26

## 0.5.11

### Patch Changes

- Updated dependencies [42f3c97]
  - @danielsimonjr/mathts-core@0.25.0
  - @danielsimonjr/mathts-expression@0.12.5
  - @danielsimonjr/mathts-functions@0.77.3
  - @danielsimonjr/mathts-plot@0.4.25

## 0.5.10

### Patch Changes

- Updated dependencies [e7a003e]
  - @danielsimonjr/mathts-core@0.24.0
  - @danielsimonjr/mathts-expression@0.12.4
  - @danielsimonjr/mathts-functions@0.77.2
  - @danielsimonjr/mathts-plot@0.4.24

## 0.5.9

### Patch Changes

- Updated dependencies [3628d5a]
  - @danielsimonjr/mathts-core@0.23.0
  - @danielsimonjr/mathts-expression@0.12.3
  - @danielsimonjr/mathts-functions@0.77.1
  - @danielsimonjr/mathts-plot@0.4.23

## 0.5.8

### Patch Changes

- Updated dependencies [22cb17e]
  - @danielsimonjr/mathts-functions@0.77.0
  - @danielsimonjr/mathts-plot@0.4.22

## 0.5.7

### Patch Changes

- Updated dependencies [5fa92f7]
  - @danielsimonjr/mathts-functions@0.76.0
  - @danielsimonjr/mathts-plot@0.4.21

## 0.5.6

### Patch Changes

- Updated dependencies [c491a7e]
- Updated dependencies [c4ba088]
  - @danielsimonjr/mathts-functions@0.75.0
  - @danielsimonjr/mathts-plot@0.4.20

## 0.5.5

### Patch Changes

- Updated dependencies [05ef781]
- Updated dependencies [3e0e278]
- Updated dependencies [ed1ab85]
  - @danielsimonjr/mathts-functions@0.74.0
  - @danielsimonjr/mathts-plot@0.4.19

## 0.5.4

### Patch Changes

- Updated dependencies [09b4dde]
- Updated dependencies [ac4212b]
- Updated dependencies [6e3a978]
- Updated dependencies [2a6c91d]
- Updated dependencies [2979fc5]
- Updated dependencies [e53b514]
- Updated dependencies [0de3d7a]
- Updated dependencies [c042500]
- Updated dependencies [2fd73e8]
  - @danielsimonjr/mathts-core@0.22.0
  - @danielsimonjr/mathts-functions@0.73.0
  - @danielsimonjr/mathts-expression@0.12.2
  - @danielsimonjr/mathts-plot@0.4.18

## 0.5.3

### Patch Changes

- Updated dependencies [8a731dc]
- Updated dependencies [b8d55ee]
- Updated dependencies [b8d55ee]
- Updated dependencies [cb18d71]
- Updated dependencies [67e132f]
- Updated dependencies [1de5cfb]
- Updated dependencies [36e8d0c]
- Updated dependencies [4245556]
- Updated dependencies [80433ef]
- Updated dependencies [d296f2b]
- Updated dependencies [9f8c4e7]
- Updated dependencies [f312049]
- Updated dependencies [ccb51a6]
- Updated dependencies [b8d55ee]
- Updated dependencies [b8d55ee]
- Updated dependencies [fa0d39c]
- Updated dependencies [b8d55ee]
- Updated dependencies [b8d55ee]
- Updated dependencies [3cb9f92]
  - @danielsimonjr/mathts-functions@0.72.0
  - @danielsimonjr/mathts-expression@0.12.1
  - @danielsimonjr/mathts-plot@0.4.17

## 0.5.2

### Patch Changes

- 78f8a1c: `--json` envelopes no longer print a shared, non-circular object as "[Circular]" the second time it appears; only a true cycle does. `topologicalSort`, `getDependents` and `getAncestors` are iterative, so a chain of tens of thousands of cells no longer overflows the stack. The executor looks cells up in a map, and in reactive mode a batch run (`runAll`, `runReport`) no longer emits `cell:stale` for dependents that run later in the same batch. `WorkbookSession` reuses its dependency graph and finds the cells affected by an edit in one traversal.
- Updated dependencies [78f8a1c]
- Updated dependencies [78f8a1c]
- Updated dependencies [78f8a1c]
- Updated dependencies [78f8a1c]
  - @danielsimonjr/mathts-functions@0.71.0
  - @danielsimonjr/mathts-plot@0.4.16
  - @danielsimonjr/mathts-core@0.21.1
  - @danielsimonjr/mathts-expression@0.12.0

## 0.5.1

### Patch Changes

- Updated dependencies [3652c57]
  - @danielsimonjr/mathts-core@0.21.0
  - @danielsimonjr/mathts-expression@0.11.1
  - @danielsimonjr/mathts-functions@0.70.1
  - @danielsimonjr/mathts-plot@0.4.15

## 0.5.0

### Minor Changes

- 9513b57: Export `DependencyNode`, `DependencyGraph`, `toDOT`, `toTeX`, `ToTexOptions`, `RenderDoc`, and `RenderCell` from the package entry. Fix `mtsw … --json` so nested `data.schemaVersion` is no longer serialized as `"[Circular]"`.

### Patch Changes

- 5833e92: Consolidate duplicate graph text renderers (`toMermaid`/`toDOT`) and info CLI commands (`capabilities`/`functions`/`templates`) per Sprint 2R workbook clone batch.
- Updated dependencies [b1da434]
- Updated dependencies [fa4e463]
- Updated dependencies [c5e752a]
- Updated dependencies [5ec27a9]
- Updated dependencies [8ed70e9]
- Updated dependencies [8b5cac4]
- Updated dependencies [71f8c3c]
- Updated dependencies [c467f72]
- Updated dependencies [2761c87]
- Updated dependencies [1f0c509]
- Updated dependencies [0b085aa]
- Updated dependencies [1203b0f]
- Updated dependencies [ab33deb]
- Updated dependencies [e2be2c7]
- Updated dependencies [156e4ea]
- Updated dependencies [4f8bceb]
- Updated dependencies [a24444b]
- Updated dependencies [9f5a065]
- Updated dependencies [45d691e]
- Updated dependencies [83d8074]
- Updated dependencies [c987ee5]
- Updated dependencies [ec7dcdb]
- Updated dependencies [d7daec0]
- Updated dependencies [e59fe83]
- Updated dependencies [c4f28d5]
- Updated dependencies [4594b6c]
- Updated dependencies [234726f]
- Updated dependencies [a01adf3]
- Updated dependencies [3f2d4e5]
- Updated dependencies [540691c]
- Updated dependencies [dc47a4b]
- Updated dependencies [af7733a]
- Updated dependencies [19c4ba7]
- Updated dependencies [bcfcff4]
- Updated dependencies [3b240fb]
- Updated dependencies [11c4559]
- Updated dependencies [58fdd7a]
- Updated dependencies [914b9b1]
- Updated dependencies [49a347a]
- Updated dependencies [8e16768]
- Updated dependencies [61d46ad]
- Updated dependencies [9dc97c5]
- Updated dependencies [1806a0a]
- Updated dependencies [48becfb]
- Updated dependencies [37c0fd4]
- Updated dependencies [a6cf17a]
- Updated dependencies [cdec291]
- Updated dependencies [55f6b3a]
- Updated dependencies [d8b1733]
- Updated dependencies [6e7532e]
- Updated dependencies [2fd47ee]
- Updated dependencies [c45524e]
- Updated dependencies [81b76ea]
- Updated dependencies [3400f59]
- Updated dependencies [bf374b0]
- Updated dependencies [18f655b]
- Updated dependencies [66d5896]
- Updated dependencies [ef55d67]
- Updated dependencies [5b9bf24]
- Updated dependencies [d305864]
- Updated dependencies [fbd543e]
- Updated dependencies [5dfc421]
- Updated dependencies [936f37e]
- Updated dependencies [e6fd1c2]
- Updated dependencies [9ee55f8]
- Updated dependencies [9009676]
- Updated dependencies [d18eed3]
- Updated dependencies [b1bdef8]
- Updated dependencies [468a9d1]
- Updated dependencies [b2a24a0]
- Updated dependencies [1f52df2]
- Updated dependencies [adfa43f]
- Updated dependencies [b802c14]
- Updated dependencies [5b79083]
- Updated dependencies [0902acd]
- Updated dependencies [2fd47ee]
- Updated dependencies [da5e661]
- Updated dependencies [35ef447]
- Updated dependencies [01e3d57]
- Updated dependencies [5179cec]
- Updated dependencies [fc6c32b]
- Updated dependencies [2b8c5b9]
- Updated dependencies [b24e3ec]
- Updated dependencies [654984e]
- Updated dependencies [f915105]
- Updated dependencies [b540dfd]
- Updated dependencies [760114e]
  - @danielsimonjr/mathts-functions@0.70.0
  - @danielsimonjr/mathts-expression@0.11.0
  - @danielsimonjr/mathts-core@0.20.0
  - @danielsimonjr/mathts-plot@0.4.14

## 0.4.13

### Patch Changes

- Updated dependencies [61426de]
  - @danielsimonjr/mathts-core@0.19.0
  - @danielsimonjr/mathts-expression@0.10.3
  - @danielsimonjr/mathts-functions@0.69.1
  - @danielsimonjr/mathts-plot@0.4.13

## 0.4.12

### Patch Changes

- Updated dependencies [02984be]
  - @danielsimonjr/mathts-functions@0.69.0
  - @danielsimonjr/mathts-plot@0.4.12

## 0.4.11

### Patch Changes

- 73def92: Retry the atomic write's rename a few times when another process holds the target open (EPERM, EBUSY, EACCES on Windows), so a `meta set`, `strip -w` or `cell` write does not fail while a scanner reads the file.

## 0.4.10

### Patch Changes

- Updated dependencies [15adc89]
  - @danielsimonjr/mathts-core@0.18.0
  - @danielsimonjr/mathts-expression@0.10.2
  - @danielsimonjr/mathts-functions@0.68.2
  - @danielsimonjr/mathts-plot@0.4.11

## 0.4.9

### Patch Changes

- Updated dependencies [f31f5ee]
  - @danielsimonjr/mathts-core@0.17.0
  - @danielsimonjr/mathts-expression@0.10.1
  - @danielsimonjr/mathts-functions@0.68.1
  - @danielsimonjr/mathts-plot@0.4.10

## 0.4.8

### Patch Changes

- Updated dependencies [75416dc]
  - @danielsimonjr/mathts-expression@0.10.0
  - @danielsimonjr/mathts-functions@0.68.0
  - @danielsimonjr/mathts-plot@0.4.9

## 0.4.7

### Patch Changes

- Updated dependencies [c9229ac]
  - @danielsimonjr/mathts-functions@0.67.0
  - @danielsimonjr/mathts-plot@0.4.8

## 0.4.6

### Patch Changes

- Updated dependencies [4f6365f]
- Updated dependencies [6e751af]
- Updated dependencies [5b7ca6d]
- Updated dependencies [dad40d9]
- Updated dependencies [07fd902]
- Updated dependencies [8b87618]
  - @danielsimonjr/mathts-functions@0.66.0
  - @danielsimonjr/mathts-expression@0.9.0
  - @danielsimonjr/mathts-core@0.16.0
  - @danielsimonjr/mathts-plot@0.4.7

## 0.4.5

### Patch Changes

- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
- Updated dependencies [8b0f960]
  - @danielsimonjr/mathts-functions@0.65.0
  - @danielsimonjr/mathts-expression@0.8.2
  - @danielsimonjr/mathts-core@0.15.5
  - @danielsimonjr/mathts-plot@0.4.6

## 0.4.4

### Patch Changes

- a13ce7e: The published `.d.ts` files now carry explicit `.js` extensions on relative imports, so a consumer on `moduleResolution` `node16` or `nodenext` can use them.
  
  Declaration emit runs under `module`/`moduleResolution` `nodenext` (`tsconfig.dts.base.json`). `tsc` copies a relative specifier into the `.d.ts` verbatim and synthesises one for an inferred type, so the emit mode is what decides whether the extension is there. An extensionless relative import in `src` is now a build error instead of a silent consumer break. A NodeNext consumer type check of the packed tarballs reported 60 errors before this change (53 TS2834, 7 TS2709) and reports 0 after it.
  
  `@danielsimonjr/mathts-functions` also imports `Decimal` and `Complex` as named exports of `decimal.js` and `complex.js`. NodeNext resolves those two packages as CommonJS, where the default export is a namespace and not usable as a type (TS2709).
- Updated dependencies [a13ce7e]
  - @danielsimonjr/mathts-core@0.15.4
  - @danielsimonjr/mathts-expression@0.8.1
  - @danielsimonjr/mathts-functions@0.64.3
  - @danielsimonjr/mathts-plot@0.4.5

## 0.4.3

### Patch Changes

- af77618: Security: the HTML, TeX and notebook exporters now make chart markup from the chart settings and data of each cell. A chart cell no longer carries markup, so an export writes no markup that the caller supplies.

## 0.4.2

### Patch Changes

- 611e2fa: Security fix: the TeX export no longer lets notebook text close a `verbatim` or `lstlisting` environment early. Code cell source, cell outputs, data cells and fenced Markdown code are written into these environments without escaping, so a body that contained the environment's own end sequence ended the environment and the rest of the body was read as LaTeX. Each such sequence in a body now gets a space after `\end`, so it prints as text. Chart output also takes the `@danielsimonjr/mathts-plot` attribute-escaping fix.
- Updated dependencies [611e2fa]
  - @danielsimonjr/mathts-plot@0.4.4

## 0.4.1

### Patch Changes

- Updated dependencies [57c8ffd]
- Updated dependencies [57c8ffd]
- Updated dependencies [57c8ffd]
- Updated dependencies [57c8ffd]
  - @danielsimonjr/mathts-core@0.15.0
  - @danielsimonjr/mathts-expression@0.8.0
  - @danielsimonjr/mathts-functions@0.64.1
  - @danielsimonjr/mathts-plot@0.4.3

## 0.4.0

### Minor Changes

- 8789126: Risch Layer 3 (Hermite + Rothstein–Trager / residue formula), prolate spheroidal wave functions, workbook `--expect-hash` and MathML→SVG typesetting.

### Patch Changes

- Updated dependencies [8789126]
  - @danielsimonjr/mathts-functions@0.64.0
  - @danielsimonjr/mathts-plot@0.4.2

## 0.3.24

### Patch Changes

- 104a1c9: Fix Complex.fromPolar Inf×0 NaN, close expression object-literal sandbox holes, and fail-closed workbook YAML chart-spec parsing.
- Updated dependencies [104a1c9]
- Updated dependencies [0592f7b]
  - @danielsimonjr/mathts-core@0.14.1
  - @danielsimonjr/mathts-expression@0.7.1
  - @danielsimonjr/mathts-functions@0.63.0
  - @danielsimonjr/mathts-plot@0.4.1

## 0.3.22

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.61.0
  - @danielsimonjr/mathts-plot@0.3.48

## 0.3.21

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.60.0
  - @danielsimonjr/mathts-plot@0.3.47

## 0.3.20

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.59.0
  - @danielsimonjr/mathts-plot@0.3.46

## 0.3.19

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.58.0
  - @danielsimonjr/mathts-plot@0.3.45

## 0.3.18

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.57.0
  - @danielsimonjr/mathts-plot@0.3.44

## 0.3.17

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.56.0
  - @danielsimonjr/mathts-plot@0.3.43

## 0.3.16

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.55.0
  - @danielsimonjr/mathts-plot@0.3.42

## 0.3.15

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.54.0
  - @danielsimonjr/mathts-plot@0.3.41

## 0.3.14

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.53.0
  - @danielsimonjr/mathts-plot@0.3.40

## 0.3.13

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.52.0
  - @danielsimonjr/mathts-plot@0.3.39

## 0.3.12

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.51.0
  - @danielsimonjr/mathts-plot@0.3.38

## 0.3.11

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.50.0
  - @danielsimonjr/mathts-plot@0.3.37

## 0.3.10

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.49.0
  - @danielsimonjr/mathts-plot@0.3.36

## 0.3.9

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.48.0
  - @danielsimonjr/mathts-plot@0.3.35

## 0.3.8

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.47.0
  - @danielsimonjr/mathts-plot@0.3.34

## 0.3.7

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.46.0
  - @danielsimonjr/mathts-plot@0.3.33

## 0.3.6

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.45.0
  - @danielsimonjr/mathts-plot@0.3.32

## 0.3.5

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.44.0
  - @danielsimonjr/mathts-plot@0.3.31

## 0.3.4

### Patch Changes

- Fix the exported `VERSION` constant, which had silently drifted from each package's published version.

  `VERSION` was a hardcoded string literal that Changesets never bumped, so it drifted: core reported `0.1.0`
  (was really 0.13.0), plot `0.2.0` (was 0.3.29), workbook `0.1.0` (was 0.3.3). Workbook's is user-facing —
  `mtsw version` (and `capabilities`/`introspect`) printed the wrong number.

  Root-cause fix (not a re-hardcode): `VERSION` is now injected at build time from each package's own
  `package.json` via a per-package `tsup.config.ts` (esbuild `define`, read Node-side so `package.json` is
  never bundled into `dist`). Tests import source, so the same define is mirrored into each `vitest.config.ts`;
  `core/tests/version.test.ts` now pins `VERSION` to `package.json` rather than a literal. `VERSION` can no
  longer drift from the published version.

- Updated dependencies
  - @danielsimonjr/mathts-core@0.13.1
  - @danielsimonjr/mathts-plot@0.3.30

## 0.3.3

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.13.0
  - @danielsimonjr/mathts-functions@0.43.2
  - @danielsimonjr/mathts-expression@0.6.7
  - @danielsimonjr/mathts-plot@0.3.29

## 0.3.2

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-core@0.12.0
  - @danielsimonjr/mathts-functions@0.43.1
  - @danielsimonjr/mathts-expression@0.6.6
  - @danielsimonjr/mathts-plot@0.3.28

## 0.3.1

### Patch Changes

- Updated dependencies
  - @danielsimonjr/mathts-functions@0.43.0
  - @danielsimonjr/mathts-core@0.11.0
  - @danielsimonjr/mathts-expression@0.6.5
  - @danielsimonjr/mathts-plot@0.3.27

## 0.3.0

### Minor Changes

- ipynb export + kill-able worker-thread run timeout

  `mtsw export --format ipynb` renders a workbook to a Jupyter notebook (nbformat v4): markdown
  cells map to notebook markdown cells, code/equation/test/data/visualization cells to code cells with
  `execute_result`/`error`/`display_data` outputs. Sibling of the existing html/tex/pdf exporters.

  `runWorkbookWithTimeout(source, { timeoutMs })` (and `mtsw run --timeout <ms>`) runs the executor in a
  `worker_threads` worker and terminates it if it exceeds the budget, so a runaway/very-long cell no
  longer hangs the process — it rejects with `WorkbookTimeoutError`. The default in-process path is
  unchanged.

## 0.2.0

### Minor Changes

- First npm release — workbook release hold lifted

  `@danielsimonjr/mathts-workbook` (headless `.mtsw` notebook runtime + `mtsw` CLI:
  `run`/`validate`/`graph`/`export`) was held from npm since 2026-06-29 pending
  release-readiness. The hold is now lifted: build and the full test suite are green, and
  the package ships from the monorepo like the others. Publishing its debut.

## 0.1.8

### Patch Changes

- Switch inter-package dependencies from exact pins to caret (`^`) ranges so compatible patch releases of MathTS packages propagate without a full-tree republish.

## 0.1.7

### Patch Changes

- Matched-set repin to `@danielsimonjr/mathts-core@0.1.4` (adds BigNumber `toBinary`/`toOctal`/`toHexadecimal`) and updated internal pins.

## 0.1.6

### Patch Changes

- Re-pin `@danielsimonjr/mathts-functions` to `0.2.5` (special-function fixes) for the matched set.

## Unreleased

### Tests

- Raise vitest line coverage of the active workbook modules to ≥90% (subtotal 99.14%; `executor.ts` 100%, `graph.ts` 100%, `parser.ts` 94.44%, `types.ts` is type-only with no executable statements). Added 27 tests across three new suites: `parser-robustness.test.ts` (parser error/`catch` path via null/undefined/throwing input, cell-type precedence, `stripOutputs` immutability), `executor-modes.test.ts` (sequential/manual stale-suppression, `runAll` topological ordering, multi-dependency scope injection, undefined-dependency skip, YAML data-cell parsing, event ordering, multi-subscriber/double-unsubscribe), and `graph-cycles.test.ts` (3-node cycles, diamond-DAG no-cycle, dangling dependency ids, deduplicated transitive dependents). No production code changed.

## 0.1.5

### Patch Changes

- Re-pin `@danielsimonjr/mathts-functions` to `0.2.4` (which now ships type declarations) to keep the matched MathTS set on one version.

## 0.1.4

### Patch Changes

- Re-pin `@danielsimonjr/mathts-functions` to `0.2.3` to keep the matched MathTS package set on a single `expression`/`functions` version.

## 0.1.3

### Patch Changes

- Pin internal `@danielsimonjr/mathts-*` dependencies to exact versions instead of `*`, so a matched package set always installs together.
- Rebuilt against `@danielsimonjr/mathts-core@0.1.3`, which restores the missing `Unit` export.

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

- Updated dependencies [e771b4e]
  - @danielsimonjr/mathts-core@0.1.1
