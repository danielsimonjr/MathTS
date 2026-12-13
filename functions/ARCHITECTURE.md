# `@danielsimonjr/mathts-functions` Layer Architecture

This document records the accepted architectural decisions for `@danielsimonjr/mathts-functions` (tracked in #2682) and the boundary rules enforced by `tools/test/functions-layers.mjs`.

## Hard constraint

**`@danielsimonjr/mathts-compat` must remain drop-in compatible with `mathjs` 15.3.0.** After every refactor step, the compat test suite, the pinned MathJS unit suite, compat's entries in `tools/test/export-lock.json`, `compat/scripts/gen-parity-names.mjs --check`, and `compat/scripts/gen-internal-names.mjs --check` must stay green.

## Layer model

Every public export of `@danielsimonjr/mathts-functions` belongs to one declared barrel, plus internal shared infrastructure:

| Directory / Barrel | Role                                                                                                                                                                                                                                                                                                                                                                  | Public entry point                                               |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `src/typed/`       | Polymorphic native implementations created with `mathTyped` (or a typed group such as `typedArithmetic`) that dispatch on argument types.                                                                                                                                                                                                                             | `.` (`src/index.ts`)                                             |
| `src/native/`      | Plain native TypeScript modules over `number[]` / `Float64Array` (numerics, signal, geometry, special, ML, graph, number theory, scalar search) without `mathTyped` dispatch overhead.                                                                                                                                                                                | `.` (`src/index.ts`)                                             |
| `src/statistics/`  | Plain statistical modules and reduction factories. The barrel exports the plain operations. The factory host still binds the reductions.                                                                                                                                                                                                                              | `.` (via `src/statistics/index.ts` and `src/factories/index.ts`) |
| `src/composite/`   | Plain modules built on factory-made functions (`inv`, `eigs`, `qr`, `quantileSeq`, `median`, `fft`/`ifft`/`complex`): descriptive statistics, structured-matrix constructors, linalg extras, named optimizers, clustering, filter design, numpy.fft-style helpers. May import `typed/`, `native/`, `factories/` and `shared/`; no other layer may import it (rule 7). | `.` (`src/index.ts`, via `src/composite/index.ts`)               |
| `src/cas/`         | Computer algebra (`solve`, `integrate`, `limit`, `taylor`, `laplace`, `symbolicIntegral`, `realRoots`, ...) built on the expression evaluator; its own layer because the evaluator reads the `typed/` barrel. May import `typed/`, `native/`, `factories/` and `shared/`; no other layer may import it (rule 6).                                                      | `.` (`src/index.ts`, via `src/cas/index.ts`)                     |
| `src/factories/`   | MathJS-compatible factory ports consumed by `@danielsimonjr/mathts-compat`.                                                                                                                                                                                                                                                                                           | `./internal/factories` (internal subpath; removed from `.`)      |
| `src/support/`     | Non-mathematical support exports (`config-api`, `help`, `importFactory`, `utils/is`, `utils/matrix-predicates`, `WasmLoader`, core’s `ArgumentsError`, `native-chain`, physical constants, `front-export`, `matrix-index-api`) and the expression entry points re-exported from `factories/evaluate` (`evaluate`, `parse`, `compile`, `parser`, ...).                 | `.` (`src/index.ts`)                                             |
| `src/shared/`      | Internal infrastructure for typed dispatch, native functions and factories.                                                                                                                                                                                                                                                                                           | Not publicly re-exported                                         |

The dependency loader, typed factory, configuration view, operator table, chain and unit factories, matrix algorithms and BigNumber helpers live in `core/src/factory-substrate/`. They use structural types for injected constructors. Import them through `@danielsimonjr/mathts-core/factory-substrate`.

The functions host binds `bindFactoryCreator` to its event emitter and `runWithConfig`. The latter coordinates configuration overlays with the seeded random generator. Native chaining stays in this package. The three hot guards in `src/utils/is.ts` stay local for inlining.

The trigonometry package owns the typed operations, angle units, inverse-function promotion and leaf factories. Both typed barrels explicitly re-export its public bindings so bundlers can discard unused functions. The default `atan2` factory handles collections even when only the standalone package is loaded. The functions host registers its optional WASM dispatch with the shared unary kernels. Standalone calls use the same JS fallback.

The matrix package exposes the bridge classes, sparse conversion, factory dispatch, collection signatures, allocation guards and unary kernels through `@danielsimonjr/mathts-matrix/internal`. Both packages use the same matrix constructors.

The arithmetic package owns typed dispatch, scalar and collection factories, input checks, complex promotion and sparse products. Its `activate.ts` initializes the shared scope in dependency order so comparisons, unit rounding, exact reductions and matrix division work on standalone imports. The host imports those instances and extends the scope with expression and other domain factories. The numeric eigenvalue kernels used by matrix norms take their BigNumber trigonometric operations from the decimal class. The two domain packages remain independent.

The arithmetic factories and `typedArithmetic` share extended GCD in `arithmetic/src/arith-factories/xgcd.ts`. Fraction arithmetic and polynomial factorization both use `gcdBigInt` from core's internal entry point.

Shared number kernels live in `core/src/kernels/number/`. Factories, typed dispatch and worker kernels import them through `@danielsimonjr/mathts-core/internal`.

Functions and expression import their error classes directly from `@danielsimonjr/mathts-core/internal`. The support barrel re-exports `ArgumentsError` at the functions package root.

### Accepted decisions (2026-12-07)

1. **Definition of typed:** A function belongs in `typed/` only if it is created with `mathTyped` (or a typed group) and dispatches on argument types. Plain functions over `number[]` / `Float64Array` belong in `native/` or the statistics domain barrel.
2. **Declared barrels** keep every public export accounted for and let plain functions bypass `mathTyped` dispatch. The statistics package still imports from functions until the ownership transfer in #2757.
3. **Shared infrastructure in `src/shared/`:** `vector-transform` and `fraction-part` live in `src/shared/`. Both `typed/` and `factories/` may import `shared/`; `shared/` imports neither layer.
4. **Factory surface moved to `./internal/factories`:** The 65 `factory_*` names, `factory_compatBridge`, and `create*ForCompat` factories move to `@danielsimonjr/mathts-functions/internal/factories` and are dropped from `.`.
5. **Matrix decompositions removed from `functions`:** `svd`, `qrPivoted`, `lq`, `rq`, `ql`, `condest`, `eigvals`, `powerIteration`, `matrixPinv`, and `lstsq` are no longer re-exported from `@danielsimonjr/mathts-functions`; users import them from `@danielsimonjr/mathts-matrix` or `@danielsimonjr/mathts-linalg`.

6. **Evaluator entry points on `support/` (2026-12-11):** `support/index.ts` re-exports the public mathjs expression API (`evaluate`, `parse`, `compile`, `parser`, `Parser`, `reviver`, `replacer`, ...) from `factories/evaluate.ts`. These are mathjs-public names, not `factory_*` constructors, so they stay on `.`; decision 4 moves only the factory constructors. `support/` is a re-export barrel and owns no code that imports `factories/`.
7. **Expression scope built on first use (2026-12-11):** `factories/evaluate.ts` merges its scope layers into the safe and unsafe expression namespaces, binds their live constants and builds both evaluators in `expressionScopes()`, on the first `evaluate`, `compile`, `Parser` or instance-evaluator call, not at module load. The transform overlay and constant binding on `factoryScope.mathWithTransform` stay at module load, because `parse(...).compile()` closes over that object and must see them without a prior `evaluate`.
8. **Composite layer (2026-12-11):** modules that call factory-built functions are not native (rule 5), so they live in `src/composite/` with their own barrel instead of being re-exported from `native/index.ts`. `numeric/propagate-uncertainty.ts` evaluates expressions, so it moved to `cas/`.

## Boundary rules

The boundary checker (`node tools/test/functions-layers.mjs`) reads `docs/Architecture/dependency-graph.json` (generated by `bun run docs:deps`) and checks:

1. **No direct non-barrel re-exports in `src/index.ts` (`directIndexExports`):** `src/index.ts` may only re-export from the declared barrels (`./typed/index.js`, `./typed/public-type-exports.js`, `./factories/index.js` until moved, `./native/index.js`, `./statistics/index.js`, `./composite/index.js`, `./cas/index.js`, `./support/index.js`) plus explicit tie-breaks (`to`, `toBest` from `./typed/unit.js`).
2. **No `typed/` → `factories/` imports (`typedImportsFactories`):** `src/typed/**` must not import `src/factories/**`. Shared infrastructure lives in `src/shared/`.
3. **No `factories/` → `typed/` imports (`factoriesImportsTyped`):** `src/factories/**` must not import `src/typed/**`, except for the named registration hooks (`registerDivideInverse`, `registerCollectionBinary`, `registerExactReductions`).
4. **No `shared/` → layer imports (`sharedImportsLayer`):** `src/shared/**` must not import `src/typed/**`, `src/factories/**`, `src/native/**`, or `src/statistics/**`.
5. **No `native/` or `statistics/` → `factories/` imports (`nativeImportsFactories`):** `src/native/**` and `src/statistics/**` must not import `src/factories/**`. When a native module needs a factory-built function, the factory layer injects it (for example `factories/index.ts` passes `simplifyScalar` to `setScalarSimplifier` in `native/scalar/scalar-simplifier.ts`).
6. **No imports into `cas/` (`layerImportsCas`):** no module outside `src/cas/` may import `src/cas/**`; only `src/index.ts` re-exports the `src/cas/index.ts` barrel. The polynomial leaves that `typed/` and `algebra/` need (`render-polynomial`, `polynomial-limits`, `polynomial-canonical`, `exact-identity`, `real-roots`) live in `src/typed/`, so the category is empty; `realRoots`, `isolateRealRoots`, `sturmSequence`, `sturmRootCount` and `descartesSignChanges` are re-exported from `typed/index.ts`.

7. **No imports into `composite/` (`layerImportsComposite`):** no module outside `src/composite/` may import `src/composite/**`; only `src/index.ts` re-exports `src/composite/index.ts`. The baselined edges (`typed/expression-eval-barrel.ts`, `typed/numeric.ts`, `typed/descriptive-expressions.ts`, `native/signal/{fir-smoothing,iir-design,spectral-peaks,system-response}.ts`, `native/scalar/fit-scalar.ts`) are pre-existing; they reach `factories/` transitively and were invisible while the composites sat at the package root.
8. **Layer barrels re-export only their own directory (`barrelReexportsOutsideLayer`):** `native/index.ts`, `statistics/index.ts`, `composite/index.ts` and `cas/index.ts` may re-export only modules under their own directory. A barrel's re-export targets belong to its layer, so a target outside the directory would escape the import rules of that layer.

**Type declarations in `functions/types/` are an allowed dependency of every layer.** `functions/types/*.d.ts` (for example `bridge-matrix.d.ts` and `public-overloads.generated.d.ts`) hold declarations only and ship in the package `files`. Any layer may import them with `import type`. The checker does not see these edges, because `dependency-graph.json` covers `src/` only; a value import from `types/` would fail at run time, so only type-only imports are allowed.

## Baseline and enforcement

During the incremental refactor (PRs 1–13), `node tools/test/functions-layers.mjs` runs against the committed baseline in `docs/Architecture/functions-layers-baseline.json`. It fails on any **new** violation beyond the baseline and reports progress as each PR shrinks the baseline. Once the refactor is complete (PR 14), the baseline is emptied and `--enforce` mode is enabled.
