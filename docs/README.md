# MathTS Documentation Index

Single map of every document in this repo, grouped by purpose and marked
**Current** (live guidance) or **Historical** (completed/superseded, kept for
reference). Looking for something? Skim the group headers, then the table.

> Status legend: ✅ **Current** · 🗄️ **Historical / archived** · ⚠️ **Stale (banner inside)**

---

## 1. Getting Started ✅

| Doc                                            | What it covers                                                          |
| ---------------------------------------------- | ----------------------------------------------------------------------- |
| [getting-started.md](getting-started.md)       | Install, first computations, instance setup.                            |
| [advanced.md](advanced.md)                     | Advanced usage patterns.                                                |
| [backends.md](backends.md)                     | JS / WASM / WebGPU backend selection.                                   |
| [determinism.md](determinism.md)               | Deterministic mode: bit-identical results across the JS and WASM tiers. |
| [performance.md](performance.md)               | Current performance guidance and numbers.                               |
| [../README.md](../README.md)                   | Repo top-level overview.                                                |
| [../CONTRIBUTING.md](../CONTRIBUTING.md)       | How to contribute.                                                      |
| [../SUPPORT.md](../SUPPORT.md)                 | Getting help.                                                           |
| [../CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md) | Community standards.                                                    |
| [../SECURITY.md](../SECURITY.md)               | Security policy / reporting.                                            |
| [../examples/README.md](../examples/README.md) | Runnable examples, including the 2026-11 scientific toolkit tour.       |

## 2. Architecture & Reference (current) ✅

### Architecture reports

The [architecture folder](Architecture/) contains the guides and two sets of reports.

- **Repository reports.** The [repo-tools folder](Architecture/repo-tools/) covers tracked TypeScript and JavaScript files.
  The map selects the TypeScript reader by file count.
  The inventory includes `.ts`, `.js`, `.mjs` and `.cjs` files. It omits Python and Workbench `.mts` files.
  Inspect the [Workbench build](../workbench/build.mjs) and [Node entry](../workbench/index.mts) for the desktop API.
  Open the [dependency graph](Architecture/repo-tools/DEPENDENCY_GRAPH.md), [file inventory](Architecture/repo-tools/FILE_INVENTORY.md),
  [test imports](Architecture/repo-tools/TEST_COVERAGE.md), [duplicate names](Architecture/repo-tools/duplicate-symbols.md)
  or [unused symbols](Architecture/repo-tools/unused-analysis.md).
  Test imports describe static references. For runtime coverage, run `bun run test:coverage`.
- **Local reports.** The MathTS generator also checks backend pairings, browser safety and package-specific policies.
  Run `bun run build` and then `bun run docs:deps`. The unlinked filenames in the table refer to these local outputs.
  Keep the two output paths separate. The tools use different graph schemas and scopes.

To refresh the repository reports, install `@danielsimonjr/repo-tools@2.17.0` on the command path.
Run the following commands at the repository root after `bun install --frozen-lockfile`.

```sh
bun run tools:deps
repo-tools check . --docs=docs/Architecture
repo-tools docs check .
```

The [map configuration](../repo-tools.config.json) directs `repo-tools map` to the repository reports folder.
The [test report](Architecture/repo-tools/test-coverage.json) stores repeated paths once to limit file size.
The keys in `coverageMap` and `testToSourceMap` keep their original file names.
Each value is an array of zero-based indexes into the shared `paths` array.
The script leaves inventory and test tables unpadded. Workspace Prettier formats the remaining reports.
`bun run tools:deps:full` runs the same command. The map already includes tests.
The architecture check reads a fresh graph. The source comment check reads the tracked files.

To restore the original report in memory, run the following code from the repository root in Node.js.

```js
const { paths, ...report } = require('./docs/Architecture/repo-tools/test-coverage.json');
for (const map of [report.coverageMap, report.testToSourceMap]) {
  for (const key of Object.keys(map)) map[key] = map[key].map((i) => paths[i]);
}
```

### Guides and local reports

| Doc                                                                    | What it covers                                                                                                                                                                                                                                                     |
| ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| [Architecture/OVERVIEW.md](Architecture/OVERVIEW.md)                   | High-level system overview.                                                                                                                                                                                                                                        |
| [Architecture/ARCHITECTURE.md](Architecture/ARCHITECTURE.md)           | Detailed architecture.                                                                                                                                                                                                                                             |
| [Architecture/COMPONENTS.md](Architecture/COMPONENTS.md)               | Per-package component reference — purpose, key exported types, and dependencies for the workspace packages.                                                                                                                                                        |
| [Architecture/API.md](Architecture/API.md)                             | Architectural API surface.                                                                                                                                                                                                                                         |
| [Architecture/DATAFLOW.md](Architecture/DATAFLOW.md)                   | Data-flow through packages.                                                                                                                                                                                                                                        |
| `Architecture/DEPENDENCY_GRAPH.md`                                     | Package dependency graph (see also the generated `dependency-graph.json/.yaml`).                                                                                                                                                                                   |
| [Architecture/WASM_ACCELERATION.md](Architecture/WASM_ACCELERATION.md) | WASM acceleration design (AssemblyScript backend).                                                                                                                                                                                                                 |
| `Architecture/wasm-pairing.md`                                         | WASM-effective function pairing (data: `wasm-pairing.json`).                                                                                                                                                                                                       |
| `Architecture/parallel-pairing.md`                                     | Worker-pool (parallel) function pairing — effective vs threshold-disabled, against the canonical `DEFAULT_THRESHOLD_BY_OP` (data: `parallel-pairing.json`).                                                                                                        |
| [Architecture/COVERAGE_POLICY.md](Architecture/COVERAGE_POLICY.md)     | Test-coverage policy (data: `coverage-policy.json`).                                                                                                                                                                                                               |
| `Architecture/TEST_COVERAGE.md`                                        | Coverage report (data: `test-coverage.json`, local output).                                                                                                                                                                                                        |
| `Architecture/unused-analysis.md`                                      | Unused-export analysis.                                                                                                                                                                                                                                            |
| `Architecture/FILE_INVENTORY.md`                                       | Complete file census — every tracked repo `.ts` (src/tests/tools/config/examples/docs) tagged reachable/build-entry/test-only/orphan/test/tool/config/example (data: `file-inventory.json`; maximal-walk self-check in `docs:deps` + `bun run check:file-census`). |
| `Architecture/webgpu-pairing.md`                                       | WebGPU-effective function pairing (data: `webgpu-pairing.json`).                                                                                                                                                                                                   |
| `Architecture/duplicate-symbols.md`                                    | Cross-package duplicate-symbol report (data: `duplicate-symbols.json`).                                                                                                                                                                                            |
| [Architecture/duplicate-backlog.md](Architecture/duplicate-backlog.md) | Duplicate-symbol backlog notes.                                                                                                                                                                                                                                    |
| [Architecture/Workbook/README.md](Architecture/Workbook/README.md)     | Workbook architecture folder index.                                                                                                                                                                                                                                |
| [FEATURE_WORKFLOW.md](FEATURE_WORKFLOW.md)                             | Feature lifecycle (idea → ROADMAP → spec → plan → `TODO.md`).                                                                                                                                                                                                      |

### Reference (API symbols)

| Doc                                                           | What it covers                                                                                                                                                                                                            |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [reference/index.md](reference/index.md)                      | Reference landing page.                                                                                                                                                                                                   |
| [reference/functions.md](reference/functions.md)              | Function reference (HTML mirror: `reference/functions.html`).                                                                                                                                                             |
| [danielsimonjr.com/MathTS](https://danielsimonjr.com/MathTS/) | Browse the [API index](https://danielsimonjr.com/MathTS/api/) or [open Workbench](https://danielsimonjr.com/MathTS/Workbench/) to edit and run scientific workbooks. See [site deployment](../CONTRIBUTING.md#releasing). |
| [reference/classes.md](reference/classes.md)                  | Class reference.                                                                                                                                                                                                          |
| [reference/constants.md](reference/constants.md)              | Constants reference.                                                                                                                                                                                                      |
| [reference/scalar-search.md](reference/scalar-search.md)      | ScalarNode toolkit, Pareto scoring, search, and non-goals.                                                                                                                                                                |

## 3. API (per package) ✅

| Doc                                            | Package                                 |
| ---------------------------------------------- | --------------------------------------- |
| [api/README.md](api/README.md)                 | API docs landing.                       |
| [api/core.md](api/core.md)                     | `@danielsimonjr/mathts-core`.           |
| [api/matrix.md](api/matrix.md)                 | `@danielsimonjr/mathts-matrix`.         |
| [api/functions.md](api/functions.md)           | `@danielsimonjr/mathts-functions`.      |
| [api/parallel.md](api/parallel.md)             | `@danielsimonjr/mathts-parallel`.       |
| [api/compat.md](api/compat.md)                 | `@danielsimonjr/mathts-compat`.         |
| [api/autograd.md](api/autograd.md)             | `@danielsimonjr/mathts-autograd`.       |
| [api/expression.md](api/expression.md)         | `@danielsimonjr/mathts-expression`.     |
| [api/gpu.md](api/gpu.md)                       | `@danielsimonjr/mathts-gpu`.            |
| [api/plot.md](api/plot.md)                     | `@danielsimonjr/mathts-plot`.           |
| [api/tensor.md](api/tensor.md)                 | `@danielsimonjr/mathts-tensor`.         |
| [api/workbook.md](api/workbook.md)             | `@danielsimonjr/mathts-workbook`.       |
| [api/typed-function.md](api/typed-function.md) | `@danielsimonjr/mathts-typed-function`. |
| [api/wasm.md](api/wasm.md)                     | `@danielsimonjr/mathts-wasm`.           |
| [api/arithmetic.md](api/arithmetic.md)         | `@danielsimonjr/mathts-arithmetic`.     |
| [api/trigonometry.md](api/trigonometry.md)     | `@danielsimonjr/mathts-trigonometry`.   |
| [api/geometry.md](api/geometry.md)             | `@danielsimonjr/mathts-geometry`.       |
| [api/statistics.md](api/statistics.md)         | `@danielsimonjr/mathts-statistics`.     |
| [api/numbers.md](api/numbers.md)               | `@danielsimonjr/mathts-numbers`.        |
| [api/parser.md](api/parser.md)                 | `@danielsimonjr/mathts-parser`.         |
| [api/ast.md](api/ast.md)                       | `@danielsimonjr/mathts-ast`.            |
| [api/evaluator.md](api/evaluator.md)           | `@danielsimonjr/mathts-evaluator`.      |
| [api/linalg.md](api/linalg.md)                 | `@danielsimonjr/mathts-linalg`.         |
| [api/signal.md](api/signal.md)                 | `@danielsimonjr/mathts-signal`.         |
| [api/units.md](api/units.md)                   | `@danielsimonjr/mathts-units`.          |

> Per-package usage docs live next to the code as `<pkg>/README.md` and
> `<pkg>/CHANGELOG.md` (core, matrix, functions, tensor, autograd, parallel,
> expression, workbook, compat, the thin re-export packages, plus
> `typed-function`).

## 4. Core concepts ✅

| Doc                                            | What it covers                         |
| ---------------------------------------------- | -------------------------------------- |
| [core/index.md](core/index.md)                 | Core landing page.                     |
| [core/configuration.md](core/configuration.md) | Config / `DEFAULT_CONFIG`.             |
| [core/extension.md](core/extension.md)         | Extending with custom functions/types. |
| [core/serialization.md](core/serialization.md) | Serialization.                         |

## 5. Data Types ✅

| Doc                                                          | What it covers      |
| ------------------------------------------------------------ | ------------------- |
| [datatypes/index.md](datatypes/index.md)                     | Data-types landing. |
| [datatypes/numbers.md](datatypes/numbers.md)                 | Numbers.            |
| [datatypes/bigints.md](datatypes/bigints.md)                 | BigInts.            |
| [datatypes/bignumbers.md](datatypes/bignumbers.md)           | BigNumbers.         |
| [datatypes/fractions.md](datatypes/fractions.md)             | Fractions.          |
| [datatypes/complex_numbers.md](datatypes/complex_numbers.md) | Complex numbers.    |
| [datatypes/matrices.md](datatypes/matrices.md)               | Matrices.           |

## 6. Expressions ✅

| Doc                                                                | What it covers                  |
| ------------------------------------------------------------------ | ------------------------------- |
| [expressions/index.md](expressions/index.md)                       | Expressions landing.            |
| [expressions/syntax.md](expressions/syntax.md)                     | Expression syntax.              |
| [expressions/parsing.md](expressions/parsing.md)                   | Parsing.                        |
| [expressions/expression_trees.md](expressions/expression_trees.md) | Expression trees / AST.         |
| [expressions/algebra.md](expressions/algebra.md)                   | Symbolic algebra.               |
| [expressions/security.md](expressions/security.md)                 | Sandbox / safe-access security. |

## 7. Migration (mathjs → MathTS) ✅

| Doc                                                            | What it covers                                                                   |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| [migration/guide.md](migration/guide.md)                       | Migration guide (compat layer + native API).                                     |
| [migration-guide.md](migration-guide.md)                       | Migrating an existing mathjs v15 codebase (user-focused companion to the above). |
| [migration/api-diff.md](migration/api-diff.md)                 | API differences.                                                                 |
| [migration/examples/basic.md](migration/examples/basic.md)     | Example: basic.                                                                  |
| [migration/examples/complex.md](migration/examples/complex.md) | Example: complex.                                                                |
| [migration/examples/matrix.md](migration/examples/matrix.md)   | Example: matrix.                                                                 |

## 8. Workbook (.mtsw) ✅

| Doc                                                                                                                        | What it covers                                                              |
| -------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| [Architecture/Workbook/MATHTS_WORKBOOK_SPECIFICATION.md](Architecture/Workbook/MATHTS_WORKBOOK_SPECIFICATION.md)           | Workbook (.mtsw) runtime spec.                                              |
| [Architecture/Workbook/MATHTS_WORKBENCH_SPECIFICATION.md](Architecture/Workbook/MATHTS_WORKBENCH_SPECIFICATION.md)         | Workbench (ISE) spec.                                                       |
| [Architecture/Workbook/MATHTS_ENHANCEMENT_ROADMAP.md](Architecture/Workbook/MATHTS_ENHANCEMENT_ROADMAP.md)                 | Workbook enhancement roadmap (forward-looking).                             |
| [superpowers/specs/2026-06-27-workbook-headless-v1-design.md](superpowers/specs/2026-06-27-workbook-headless-v1-design.md) | Workbook **headless v1** runtime design spec (CLI/terminal `.mtsw`; Draft). |

> The `Architecture/Workbook/` folder also holds reference source/example files
> (`*.ts`, `*.mtsw`, `mathts-architecture.mermaid`).

## 9. Inventory (archived) 🗄️

Snapshot of the codebase surface. See the staleness banner on the summary.

| Doc                                                                                                              | What it covers                       |
| ---------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| [archive/inventory/00-summary.md](archive/inventory/00-summary.md)                                               | Inventory summary (⚠️ stale banner). |
| [archive/inventory/01-core-types-and-typed-functions.md](archive/inventory/01-core-types-and-typed-functions.md) | Core types & typed functions.        |
| [archive/inventory/02-synced-factories.md](archive/inventory/02-synced-factories.md)                             | Synced mathjs factories.             |
| [archive/inventory/03-matrix-wasm-parallel.md](archive/inventory/03-matrix-wasm-parallel.md)                     | Matrix / WASM / parallel.            |
| [archive/inventory/04-expression-compat-workbook.md](archive/inventory/04-expression-compat-workbook.md)         | Expression / compat / workbook.      |
| [archive/inventory/05-integration-gaps.md](archive/inventory/05-integration-gaps.md)                             | Integration gaps.                    |

## 10. Roadmaps & Gap Analyses ✅/🗄️

`docs/roadmap/` is the live roadmap area. It is heavily cross-linked from
`CHANGELOG.md` and the root `TODO.md`, so files stay here even after a wave
ships — completed proposals double as the source-of-truth for any deferred
items they still track.

Independent reviews and gap analyses archived on 2026-11-25 live under
[`reports/`](reports/README.md). For numeric and symbolic correctness, the
sources of truth are NumPy, SciPy, SymPy and PySR; Mathematica, Mathcad and
MATLAB are feature references only. See
[reports/README.md — Sources of truth](reports/README.md#sources-of-truth).

### Active ✅

| Doc                                                                                                      | What it covers                                                                                                                  |
| -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| [reports/README.md](reports/README.md)                                                                   | Index of archived independent reviews (mathjs 15.3.0 parity; six-system parity vs NumPy/SciPy/PySR/Mathematica/Mathcad/MATLAB). |
| [roadmap/GAP_ANALYSIS_BRIDGES_AND_MATH_FUNCTIONS.md](roadmap/GAP_ANALYSIS_BRIDGES_AND_MATH_FUNCTIONS.md) | Monorepo bridge/function gap analysis.                                                                                          |
| [roadmap/GAP_ANALYSIS_WASM_CANDIDATES.md](roadmap/GAP_ANALYSIS_WASM_CANDIDATES.md)                       | WASM-candidate gap analysis.                                                                                                    |
| [roadmap/REMAINING_ACCELERATION_CANDIDATES.md](roadmap/REMAINING_ACCELERATION_CANDIDATES.md)             | Remaining acceleration triage + plan.                                                                                           |
| [roadmap/ACCELERATION_BENCHMARKS.md](roadmap/ACCELERATION_BENCHMARKS.md)                                 | Acceleration benchmark records.                                                                                                 |
| [roadmap/BUN_MIGRATION.md](roadmap/BUN_MIGRATION.md)                                                     | Bun package-manager / script-runner migration (Phase 1 landed).                                                                 |
| [roadmap/DOMAIN_FUNCTION_GAP_ANALYSIS_2026-06-30.md](roadmap/DOMAIN_FUNCTION_GAP_ANALYSIS_2026-06-30.md) | Domain function gap analysis (2026-06-30).                                                                                      |
| [roadmap/EXPORT_TRIAGE.md](roadmap/EXPORT_TRIAGE.md)                                                     | Export surface triage.                                                                                                          |
| [roadmap/LEAN_INTEGRATION_PLAN.md](roadmap/LEAN_INTEGRATION_PLAN.md)                                     | Lean 4 package and new mathematics packages (plan, not implemented).                                                            |
| [roadmap/ORACLE_COVERAGE_MATRIX.md](roadmap/ORACLE_COVERAGE_MATRIX.md)                                   | Oracle coverage matrix.                                                                                                         |
| [roadmap/ORACLE_GAP_INVENTORY_2026-07-15.md](roadmap/ORACLE_GAP_INVENTORY_2026-07-15.md)                 | Oracle gap inventory (2026-07-15).                                                                                              |
| [roadmap/SCIENTIFIC_LIBRARY_ROADMAP_2026-07-02.md](roadmap/SCIENTIFIC_LIBRARY_ROADMAP_2026-07-02.md)     | Scientific library roadmap (2026-07-02).                                                                                        |
| [roadmap/GAP_ANALYSIS_2026-11-04.md](roadmap/GAP_ANALYSIS_2026-11-04.md)                                 | 2026-11-04 SciPy/NumPy/SymPy/mathjs/MATLAB gap analysis — all 32 items shipped in `functions@0.72.0` (PR #590).                 |
| [roadmap/CLONES_REMAINING.md](roadmap/CLONES_REMAINING.md)                                               | Remaining clone pairs after Sprint 2R.                                                                                          |
| [roadmap/STATISTICS_GAP_AUDIT_2026-07-06.md](roadmap/STATISTICS_GAP_AUDIT_2026-07-06.md)                 | Statistics gap audit (2026-07-06).                                                                                              |
| [roadmap/UPSTREAM_FIX_AUDIT_2026-07-05.md](roadmap/UPSTREAM_FIX_AUDIT_2026-07-05.md)                     | Upstream fix audit (2026-07-05).                                                                                                |
| [roadmap/TYPED_FUNCTION_IMPROVEMENTS.md](roadmap/TYPED_FUNCTION_IMPROVEMENTS.md)                         | Typed-function improvement backlog.                                                                                             |
| [roadmap/WORKERPOOL_IMPROVEMENTS.md](roadmap/WORKERPOOL_IMPROVEMENTS.md)                                 | WorkerPool improvement backlog.                                                                                                 |
| [audit/2026-10-22-codebase-audit.md](audit/2026-10-22-codebase-audit.md)                                 | Whole-codebase audit: duplicates, dead code, reuse map for scalar-search milestones, open issues.                               |
| [audit/2026-10-22-issues-final.md](audit/2026-10-22-issues-final.md)                                     | Final issue texts for the 2026-10-22 audit (I-1 … I-18).                                                                        |
| [audit/2026-11-04-optimization-completion-audit.md](audit/2026-11-04-optimization-completion-audit.md)   | Optimization and completion audit of every package (2026-11-04), with the implemented fixes.                                    |

### Completed / superseded (kept in place — still cross-linked) 🗄️

| Doc                                                                                | Status                                                         |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| [roadmap/FUNCTION_GAPS.md](roadmap/FUNCTION_GAPS.md)                               | Slices promoted; referenced by TODO/CHANGELOG.                 |
| [roadmap/FUNCTION_GAPS_AUDIT.md](roadmap/FUNCTION_GAPS_AUDIT.md)                   | Audit roadmap closed (Waves 1–6); still tracks B.1 playbook.   |
| [roadmap/GAP_CLOSURE_PROPOSAL.md](roadmap/GAP_CLOSURE_PROPOSAL.md)                 | Tier-1 landed; still tracks deferred slices.                   |
| [roadmap/GAP_CLOSURE_PROPOSAL_WAVE4.md](roadmap/GAP_CLOSURE_PROPOSAL_WAVE4.md)     | Wave 4 landed.                                                 |
| [roadmap/GAP_CLOSURE_PROPOSAL_WAVE5.md](roadmap/GAP_CLOSURE_PROPOSAL_WAVE5.md)     | Wave 5 landed.                                                 |
| [roadmap/GAP_CLOSURE_PROPOSAL_WAVE6.md](roadmap/GAP_CLOSURE_PROPOSAL_WAVE6.md)     | Wave 6 complete (all 5 slices).                                |
| [roadmap/ITENSOR_PARITY.md](roadmap/ITENSOR_PARITY.md)                             | ITensor parity — six phases, all green (historical design).    |
| [roadmap/UNIFIED_WEBGPU_PATH.md](roadmap/UNIFIED_WEBGPU_PATH.md)                   | Unified GPU-resident path — superseded by phased WebGPU specs. |
| [roadmap/EXPANSION_PLAN.md](roadmap/EXPANSION_PLAN.md)                             | v3 — executed (all workstreams complete).                      |
| [roadmap/MATHJS_SYNC_ROADMAP.md](roadmap/MATHJS_SYNC_ROADMAP.md)                   | Superseded by GAP_ANALYSIS_BRIDGES.                            |
| [roadmap/WASM_OPTIMIZATION_EVALUATION.md](roadmap/WASM_OPTIMIZATION_EVALUATION.md) | Implementation complete (2026-04-10).                          |
| [roadmap/WASM_PAIRING_GAP_PLAN.md](roadmap/WASM_PAIRING_GAP_PLAN.md)               | Executed 2026-06-25.                                           |

## 11. Planning ✅/🗄️

| Doc                                                                                                        | Status                                                  |
| ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| [archive/plans/CLONES_PHASE_6_PLAN.md](archive/plans/CLONES_PHASE_6_PLAN.md)                               | 🗄️ Completed. Phase 6 clone pairs (merge or keep).      |
| [archive/plans/CLONES_REFACTOR_PLAN.md](archive/plans/CLONES_REFACTOR_PLAN.md)                             | 🗄️ Completed. Remaining clone pairs (merge or keep).    |
| [archive/plans/COMPLETION_PLAN.md](archive/plans/COMPLETION_PLAN.md)                                       | 🗄️ Completed. Completion of B9 and the residual units.  |
| [archive/plans/CORE_SPRINT_PLAN.md](archive/plans/CORE_SPRINT_PLAN.md)                                     | 🗄️ Completed. Core sprint (speed, stability, security). |
| [archive/plans/PHASE_7_PERFORMANCE_PLAN.md](archive/plans/PHASE_7_PERFORMANCE_PLAN.md)                     | 🗄️ Completed. Phase 7 runtime performance.              |
| [archive/plans/SYMBOLIC_REGRESSION_EXPANSION_PLAN.md](archive/plans/SYMBOLIC_REGRESSION_EXPANSION_PLAN.md) | 🗄️ SR-1…SR-17 merged.                                   |

Historical snapshots:

| Doc                                                                                                                              | Status                                                          |
| -------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| [archive/planning/MASTER_ROADMAP.md](archive/planning/MASTER_ROADMAP.md)                                                         | 🗄️ April 2026 master index snapshot.                            |
| [archive/planning/PRIORITY_STATUS.md](archive/planning/PRIORITY_STATUS.md)                                                       | 🗄️ April 2026 sprint status snapshot (166/166).                 |
| [archive/planning/MATHTS_SPRINT_TRACKER.md](archive/planning/MATHTS_SPRINT_TRACKER.md)                                           | 🗄️ Sprint tracker snapshot (phases 1–6 complete).               |
| [archive/planning/MATHTS_PRIORITY_IMPLEMENTATION_GUIDE.md](archive/planning/MATHTS_PRIORITY_IMPLEMENTATION_GUIDE.md)             | 🗄️ Historical implementation-pattern guide (old sprint layout). |
| [archive/planning/MATHTS_PRIORITY_IMPLEMENTATION_GUIDE_PART2.md](archive/planning/MATHTS_PRIORITY_IMPLEMENTATION_GUIDE_PART2.md) | 🗄️ Historical guide, part 2.                                    |
| [archive/planning/CONSOLIDATED_CORRECTIVE_ACTION_PLAN.md](archive/planning/CONSOLIDATED_CORRECTIVE_ACTION_PLAN.md)               | 🗄️ Dec-2025 pre-monorepo corrective plan (v2).                  |
| [archive/planning/CORRECTIVE_ACTION_PLAN.md](archive/planning/CORRECTIVE_ACTION_PLAN.md)                                         | 🗄️ Superseded by the consolidated v2 above.                     |
| [archive/planning/MATHTS_BUILDING_PLAN.md](archive/planning/MATHTS_BUILDING_PLAN.md)                                             | 🗄️ Original Dec-2025 building plan (planning phase).            |

## 12. Refactoring (archived) 🗄️

Completed refactoring reports were moved to [`archive/refactoring/`](archive/refactoring/).

| Doc                                                                                                                          | What it covers                            |
| ---------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------- |
| [archive/refactoring/DUPLICATION_AUDIT.md](archive/refactoring/DUPLICATION_AUDIT.md)                                         | Duplication audit (generated 2026-06-26). |
| [archive/refactoring/DEFERRED_WORK_IMPLEMENTATION_PLAN.md](archive/refactoring/DEFERRED_WORK_IMPLEMENTATION_PLAN.md)         | Plan for deferred work.                   |
| [archive/refactoring/PARALLEL_COMPUTING_IMPROVEMENT_PLAN.md](archive/refactoring/PARALLEL_COMPUTING_IMPROVEMENT_PLAN.md)     | Parallel-computing improvement plan.      |
| [archive/refactoring/SCIENTIFIC_COMPUTING_IMPROVEMENT_PLAN.md](archive/refactoring/SCIENTIFIC_COMPUTING_IMPROVEMENT_PLAN.md) | Scientific-computing improvement plan.    |

> Candidate data files: `archive/refactoring/ASSEMBLYSCRIPT_CANDIDATES.json`,
> `archive/refactoring/WASM_REFACTORING_CANDIDATES.json`.

## 13. Repo-root operational docs

| Doc                                                                                | Status                                                                                   |
| ---------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| [../CHANGELOG.md](../CHANGELOG.md)                                                 | ✅ Release history.                                                                      |
| [../TODO.md](../TODO.md)                                                           | ✅ Live TODO.                                                                            |
| [../AGENTS.md](../AGENTS.md)                                                       | ✅ Agent / repo orientation.                                                             |
| [../CLAUDE.md](../CLAUDE.md)                                                       | ✅ Claude Code project guide.                                                            |
| [../BUG_AUDIT_2026-05-25.md](../BUG_AUDIT_2026-05-25.md)                           | ✅ Bug audit (2026-05-25).                                                               |
| [../MATH_CORRECTNESS_AUDIT_2026-06-29.md](../MATH_CORRECTNESS_AUDIT_2026-06-29.md) | ✅ Math correctness audit (2026-06-29); harness in `tools/math-correctness-audit/`.      |
| [BENCHMARK_RESULTS.md](BENCHMARK_RESULTS.md)                                       | 🗄️ Predates the WASM backend — see [performance.md](performance.md) for current numbers. |

## 14. Superpowers (historical design records) 🗄️

Agent-authored execution plans and design specs (2026-06/07). Kept for traceability;
most work is landed or superseded by `docs/roadmap/` and package changelogs.

### Selected plans ([archive/plans/](archive/plans/))

| Doc                                                                                                                                                | Topic                          |
| -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| [archive/plans/2026-07-03-unit-merge.md](archive/plans/2026-07-03-unit-merge.md)                                                                   | Unit merge into core           |
| [archive/plans/2026-07-07-plotting.md](archive/plans/2026-07-07-plotting.md)                                                                       | Plot package                   |
| [archive/plans/2026-07-08-plot-tikz-backend.md](archive/plans/2026-07-08-plot-tikz-backend.md)                                                     | TikZ backend                   |
| [archive/plans/2026-07-08-workbook-tex-export.md](archive/plans/2026-07-08-workbook-tex-export.md)                                                 | Workbook TeX export            |
| [archive/plans/2026-07-09-export-formats-expansion.md](archive/plans/2026-07-09-export-formats-expansion.md)                                       | Export formats expansion       |
| [archive/plans/2026-07-10-extract-mathts-gpu-foundation.md](archive/plans/2026-07-10-extract-mathts-gpu-foundation.md)                             | GPU foundation extraction      |
| [archive/plans/2026-07-10-webgpu-spec1a-extract-gpu.md](archive/plans/2026-07-10-webgpu-spec1a-extract-gpu.md)                                     | WebGPU Spec 1a                 |
| [archive/plans/2026-07-15-phase0-correctness-fixes.md](archive/plans/2026-07-15-phase0-correctness-fixes.md)                                       | Phase 0 correctness            |
| [archive/plans/2026-07-15-phase1-foundational-primitives.md](archive/plans/2026-07-15-phase1-foundational-primitives.md)                           | Phase 1 primitives             |
| [archive/plans/2026-07-15-phase2-optimization-core.md](archive/plans/2026-07-15-phase2-optimization-core.md)                                       | Phase 2 optimization           |
| [archive/plans/2026-07-16-phase3-regression-ml.md](archive/plans/2026-07-16-phase3-regression-ml.md)                                               | Phase 3 regression / ML        |
| [archive/plans/2026-07-16-phase4-statistics-inference.md](archive/plans/2026-07-16-phase4-statistics-inference.md)                                 | Phase 4 statistics             |
| [archive/plans/2026-07-16-phase5-special-functions.md](archive/plans/2026-07-16-phase5-special-functions.md)                                       | Phase 5 special functions      |
| [archive/plans/2026-07-16-phase6-signal-breadth.md](archive/plans/2026-07-16-phase6-signal-breadth.md)                                             | Phase 6 signal                 |
| [archive/plans/2026-07-16-phase7-advanced-linalg.md](archive/plans/2026-07-16-phase7-advanced-linalg.md)                                           | Phase 7 linalg                 |
| [archive/plans/2026-07-16-phase8-graph-geometry-cas-intervals.md](archive/plans/2026-07-16-phase8-graph-geometry-cas-intervals.md)                 | Phase 8 graph / geometry / CAS |
| [archive/plans/2026-07-20-factorization-layer1-univariate.md](archive/plans/2026-07-20-factorization-layer1-univariate.md)                         | Factorization layer 1          |
| [archive/plans/2026-07-20-factorization-layer2-multivariate-kronecker.md](archive/plans/2026-07-20-factorization-layer2-multivariate-kronecker.md) | Factorization layer 2          |
| [archive/plans/2026-07-20-risch-layer1-rational-integration.md](archive/plans/2026-07-20-risch-layer1-rational-integration.md)                     | Risch layer 1                  |
| [archive/plans/2026-11-05-upt-integration-gaps.md](archive/plans/2026-11-05-upt-integration-gaps.md)                                               | UPT integration gaps           |

### Specs (`superpowers/specs/`, 16 files)

| Doc                                                                                                                                      | Topic                         |
| ---------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| [superpowers/specs/2026-06-27-workbook-cell-mutation-design.md](superpowers/specs/2026-06-27-workbook-cell-mutation-design.md)           | Workbook cell mutation        |
| [superpowers/specs/2026-06-27-workbook-gui-read-contract-design.md](superpowers/specs/2026-06-27-workbook-gui-read-contract-design.md)   | Workbook GUI read contract    |
| [superpowers/specs/2026-06-27-workbook-headless-v1-design.md](superpowers/specs/2026-06-27-workbook-headless-v1-design.md)               | Workbook headless v1          |
| [superpowers/specs/2026-06-27-workbook-roundtrip-cli-design.md](superpowers/specs/2026-06-27-workbook-roundtrip-cli-design.md)           | Workbook CLI round-trip       |
| [superpowers/specs/2026-06-27-workbook-serve-design.md](superpowers/specs/2026-06-27-workbook-serve-design.md)                           | Workbook serve                |
| [superpowers/specs/2026-06-28-workbook-render-export-design.md](superpowers/specs/2026-06-28-workbook-render-export-design.md)           | Workbook render / export      |
| [superpowers/specs/2026-07-07-plotting-design.md](superpowers/specs/2026-07-07-plotting-design.md)                                       | Plotting design               |
| [superpowers/specs/2026-07-08-latex-output-design.md](superpowers/specs/2026-07-08-latex-output-design.md)                               | LaTeX output                  |
| [superpowers/specs/2026-07-09-export-formats-expansion-design.md](superpowers/specs/2026-07-09-export-formats-expansion-design.md)       | Export formats design         |
| [superpowers/specs/2026-07-10-webgpu-acceleration-design.md](superpowers/specs/2026-07-10-webgpu-acceleration-design.md)                 | WebGPU acceleration (phased)  |
| [superpowers/specs/2026-07-10-webgpu-spec1b-flag-matmul.md](superpowers/specs/2026-07-10-webgpu-spec1b-flag-matmul.md)                   | WebGPU Spec 1b flag / matmul  |
| [superpowers/specs/2026-07-20-multivariate-factorization-design.md](superpowers/specs/2026-07-20-multivariate-factorization-design.md)   | Multivariate factorization    |
| [superpowers/specs/2026-07-20-risch-integration-design.md](superpowers/specs/2026-07-20-risch-integration-design.md)                     | Risch integration             |
| [superpowers/specs/2026-07-21-risch-layer2-quadratic-surd-design.md](superpowers/specs/2026-07-21-risch-layer2-quadratic-surd-design.md) | Risch layer 2 quadratic surd  |
| [superpowers/specs/2026-11-05-upt-integration-gaps-design.md](superpowers/specs/2026-11-05-upt-integration-gaps-design.md)               | UPT integration gaps (design) |
| [superpowers/specs/2026-11-11-dogfood-relay-design.md](superpowers/specs/2026-11-11-dogfood-relay-design.md)                             | Dogfood relay (design)        |

## Other records

| Folder                                                     | Contents                                    |
| ---------------------------------------------------------- | ------------------------------------------- |
| [persona-sessions/](persona-sessions/)                     | Persona review sessions.                    |
| [benchmarks/](benchmarks/)                                 | Benchmark run data (JSON and text).         |
| [reports/](reports/)                                       | Independent review reports.                 |
| [superpowers/classification/](superpowers/classification/) | Issue classification records.               |
| [superpowers/optimization/](superpowers/optimization/)     | Optimization inventory and challenge notes. |

## 15. Archive (historical) 🗄️

Completed/superseded work, moved out of the active tree. See
[archive/README.md](archive/README.md).

| Folder                                       | Contents                                                   |
| -------------------------------------------- | ---------------------------------------------------------- |
| [archive/plans/](archive/plans/)             | 49 historical designs and plans.                           |
| [archive/refactoring/](archive/refactoring/) | 10 refactoring documents and 2 candidate data files.       |
| [archive/sprints/](archive/sprints/)         | 50 sprint TODO JSON files (Phases 1–10, all complete).     |
| [archive/planning/](archive/planning/)       | 8 historical planning snapshots and implementation guides. |
| [archive/inventory/](archive/inventory/)     | 6 stale April 2026 codebase inventory snapshots.           |
