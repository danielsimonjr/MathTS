# `@danielsimonjr/mathts-functions` Layer Architecture

This document records the accepted architectural decisions for `@danielsimonjr/mathts-functions` (tracked in #2682) and the boundary rules enforced by `tools/test/functions-layers.mjs`.

## Hard constraint

**`@danielsimonjr/mathts-compat` must remain drop-in compatible with `mathjs` 15.3.0.** After every refactor step, the compat test suite, the pinned MathJS unit suite, compat's entries in `tools/test/export-lock.json`, `compat/scripts/gen-parity-names.mjs --check`, and `compat/scripts/gen-internal-names.mjs --check` must stay green.

## Layer model

Every public export of `@danielsimonjr/mathts-functions` belongs to one declared barrel, plus internal shared infrastructure:

| Directory / Barrel | Role                                                                                                                                                                                                                                                                                                                                        | Public entry point                                          |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `src/typed/`       | Polymorphic native implementations created with `mathTyped` (or a typed group such as `typedArithmetic`) that dispatch on argument types.                                                                                                                                                                                                   | `.` (`src/index.ts`)                                        |
| `src/native/`      | Plain native TypeScript modules over `number[]` / `Float64Array` (numerics, statistics, signal, geometry, special, ML, graph, number theory, scalar search) without `mathTyped` dispatch overhead.                                                                                                                                          | `.` (`src/index.ts`)                                        |
| `src/cas/`         | Computer algebra (`solve`, `integrate`, `limit`, `taylor`, `laplace`, `symbolicIntegral`, `realRoots`, ...) built on the expression evaluator; its own layer because the evaluator reads the `typed/` barrel. May import `typed/`, `native/`, `factories/` and `shared/`; no other layer may import it (rule 6).                            | `.` (`src/index.ts`, via `src/cas/index.ts`)                |
| `src/factories/`   | MathJS-compatible factory ports consumed by `@danielsimonjr/mathts-compat`.                                                                                                                                                                                                                                                                 | `./internal/factories` (internal subpath; removed from `.`) |
| `src/support/`     | Non-mathematical support exports (`config-api`, `help`, `importFactory`, `utils/is`, `utils/matrix-predicates`, `WasmLoader`, error classes, `native-chain`, physical constants, `front-export`, `matrix-index-api`) and the expression entry points re-exported from `factories/evaluate` (`evaluate`, `parse`, `compile`, `parser`, ...). | `.` (`src/index.ts`)                                        |
| `src/shared/`      | Internal infrastructure shared by both `typed/` and `factories/` (`scope`, `matrix-bridge`, `sparse-adapter`, `typed-bridge`, `config`).                                                                                                                                                                                                    | Not publicly re-exported                                    |

### Accepted decisions (2026-12-07)

1. **Definition of typed:** A function belongs in `typed/` only if it is created with `mathTyped` (or a typed group) and dispatches on argument types. Plain functions over `number[]` / `Float64Array` belong in `native/`, not `typed/`.
2. **Three declared barrels (`typed/`, `factories/`, `native/`) plus `support/`:** Avoids forcing ~650 plain functions through `mathTyped` dispatch overhead while keeping every public export accounted for by a declared barrel.
3. **Shared infrastructure in `src/shared/`:** `scope`, `matrix-bridge`, `sparse-adapter`, `typed-bridge`, and `config` live in `src/shared/`. Both `typed/` and `factories/` may import `shared/`; `shared/` imports neither layer.
4. **Factory surface moved to `./internal/factories`:** The 65 `factory_*` names, `factory_compatBridge`, and `create*ForCompat` factories move to `@danielsimonjr/mathts-functions/internal/factories` and are dropped from `.`.
5. **Matrix decompositions removed from `functions`:** `svd`, `qrPivoted`, `lq`, `rq`, `ql`, `condest`, `eigvals`, `powerIteration`, `matrixPinv`, and `lstsq` are no longer re-exported from `@danielsimonjr/mathts-functions`; users import them from `@danielsimonjr/mathts-matrix` or `@danielsimonjr/mathts-linalg`.

## Boundary rules

The boundary checker (`node tools/test/functions-layers.mjs`) reads `docs/Architecture/dependency-graph.json` (generated by `bun run docs:deps`) and checks:

1. **No direct non-barrel re-exports in `src/index.ts` (`directIndexExports`):** `src/index.ts` may only re-export from the declared barrels (`./typed/index.js`, `./typed/public-type-exports.js`, `./factories/index.js` until moved, `./native/index.js`, `./cas/index.js`, `./support/index.js`) plus explicit tie-breaks (`to`, `toBest` from `./typed/unit.js`).
2. **No `typed/` → `factories/` imports (`typedImportsFactories`):** `src/typed/**` must not import `src/factories/**`. Shared infrastructure lives in `src/shared/`.
3. **No `factories/` → `typed/` imports (`factoriesImportsTyped`):** `src/factories/**` must not import `src/typed/**`, except for the named registration hooks (`registerDivideInverse`, `registerCollectionBinary`, `registerExactReductions`).
4. **No `shared/` → layer imports (`sharedImportsLayer`):** `src/shared/**` must not import `src/typed/**`, `src/factories/**`, or `src/native/**`.
5. **No `native/` → `factories/` imports (`nativeImportsFactories`):** `src/native/**` must not import `src/factories/**`. When a native module needs a factory-built function, the factory layer injects it (for example `factories/index.ts` passes `simplifyScalar` to `setScalarSimplifier` in `native/scalar/scalar-simplifier.ts`).
6. **No imports into `cas/` (`layerImportsCas`):** no module outside `src/cas/` may import `src/cas/**`; only `src/index.ts` re-exports the `src/cas/index.ts` barrel. The nine baselined edges are pre-existing imports of CAS leaves (`render-polynomial`, `polynomial-limits`, `polynomial-canonical`, `exact-identity`, `real-roots`) by `typed/algebra.ts`, `typed/polynomial-ideal.ts`, `typed/factorization/multi-poly.ts`, `typed/polynomial-root-expressions.ts`, `algebra/simplify.ts` and `algebra/symbolicEqual.ts` (including the module cycle `typed/algebra.ts` ↔ `cas/polynomial-canonical.ts`); a later #2682 step moves those leaves below `typed/` and empties the category.

## Baseline and enforcement

During the incremental refactor (PRs 1–13), `node tools/test/functions-layers.mjs` runs against the committed baseline in `docs/Architecture/functions-layers-baseline.json`. It fails on any **new** violation beyond the baseline and reports progress as each PR shrinks the baseline. Once the refactor is complete (PR 14), the baseline is emptied and `--enforce` mode is enabled.
