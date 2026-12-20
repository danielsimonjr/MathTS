# MathTS Master Roadmap

> **Status: Superseded / Historical as of 2026-10-22.** April 2026 index only. Workbook
> cells evaluate through the expression engine today; `@danielsimonjr/mathts-functions` is
> **0.69.2**. See [`../../ROADMAP.md`](../../../ROADMAP.md) and [`../README.md`](../../README.md).

**Updated**: 2026-04-10 (snapshot)
**Current State**: v0.1.2 published, 90 test files, 2916 tests, ~492 functions

---

## Active Items (sorted by time × complexity)

| #   | Item                                          | Status                   | Effort    | Dependency                |
| --- | --------------------------------------------- | ------------------------ | --------- | ------------------------- |
| —   | ~~Sync remaining 17 mathjs matrix ops~~       | ~~DONE~~                 | 1-2 weeks | None                      |
| 2   | Workbook ↔ Expression wiring                  | Deferred                 | 2-3 days  | None                      |
| 3   | Scientific Calculator (Electron, 5 panels)    | Not started              | 3-4 weeks | Factory activation (done) |
| 4   | Deno Notebook (live documents)                | Not started              | 1-2 weeks | Workbook + Expression     |
| 5   | ISE Workbench (3-zone split, LaTeX, graphing) | Not started (0/16 tasks) | 6-8 weeks | Scientific Calculator     |
| 6   | ISE Guided Discovery & Education              | Not started              | 2-3 weeks | ISE Workbench             |

## Completed Items

| Item                                                                                           | Status                          | Date       |
| ---------------------------------------------------------------------------------------------- | ------------------------------- | ---------- |
| 166/166 sprint tasks                                                                           | 100%                            | 2026-04-05 |
| 242/273 factory activation (89%)                                                               | Done — 31 are infrastructure    | 2026-04-05 |
| Fix all pre-existing issues                                                                    | Done (18 bugs from code review) | 2026-04-05 |
| 60 new functions beyond mathjs (v0.1.2)                                                        | Done                            | 2026-04-05 |
| 190 additional functions (algebra, CAS, graph, dist-objects, hypothesis, numeric, +extensions) | Done                            | 2026-04-10 |
| Sync 190/207 mathjs functions (17 matrix ops deferred)                                         | Done — 190 of 207               | 2026-04-10 |
| typed-function improvements (Symbol-based type ID, safe conversions)                           | Done                            | 2026-04-05 |
| workerpool improvements (SharedArrayBuffer, warmup, metrics)                                   | Done                            | 2026-04-05 |
| WASM acceleration expansion (1,000+ exports, full AS parity)                                   | Done                            | 2026-04-10 |
| WASM optimization (75 high+medium functions)                                                   | Done                            | 2026-04-10 |
| 9 matrix operations (characteristicPolynomial, cholesky, jordanForm, etc.)                     | Done                            | 2026-04-10 |
| WASM backend integration (WASM loader, BackendManager routing)                                 | Done                            | 2026-04-05 |
| Expression compiler/evaluator (16 node types, evaluate())                                      | Done                            | 2026-04-03 |
| Matrix bridge (BridgeDenseMatrix, BridgeSparseMatrix CSC)                                      | Done                            | 2026-04-03 |
| BigNumber math methods (22 Taylor series)                                                      | Done                            | 2026-04-03 |
| Type bridge (duck-typing markers)                                                              | Done                            | 2026-04-03 |
| WASM FFT + eig/svd + parallel dispatch                                                         | Done                            | 2026-04-05 |
| npm publishing (10 packages at v0.1.2)                                                         | Done                            | 2026-04-05 |
| Bundle optimization (57% reduction, 662 KB)                                                    | Done                            | 2026-04-05 |
| Performance regression tests (23 benchmarks)                                                   | Done                            | 2026-04-05 |
| User-facing documentation (21 files)                                                           | Done                            | 2026-04-05 |
| All dependency graphs regenerated                                                              | Done                            | 2026-04-10 |

## Design Specs (not yet implemented)

| Spec                    | Size   | Location                                                     |
| ----------------------- | ------ | ------------------------------------------------------------ |
| Workbench Specification | 229 KB | docs/Architecture/Workbook/MATHTS_WORKBENCH_SPECIFICATION.md |
| Enhancement Roadmap     | 46 KB  | docs/Architecture/Workbook/MATHTS_ENHANCEMENT_ROADMAP.md     |
| Workbook Specification  | 8 KB   | docs/Architecture/Workbook/MATHTS_WORKBOOK_SPECIFICATION.md  |
| ISE Gap Analysis        | 8 KB   | docs/archive/plans/2026-03-05-ise-gap-analysis.md            |

## Plan Documents

| Plan                                | Location                                                    |
| ----------------------------------- | ----------------------------------------------------------- |
| mathjs Sync Roadmap (207 functions) | docs/roadmap/MATHJS_SYNC_ROADMAP.md                         |
| Scientific Calculator Plan          | docs/archive/plans/2026-03-04-scientific-calculator-plan.md |
| ISE Workbench Plan (16 tasks)       | docs/archive/plans/2026-03-05-ise-workbench-plan.md         |
| Deno Notebook Option                | docs/archive/plans/2026-03-05-deno-notebook-option.md       |
| New Math Functions Design           | docs/archive/plans/2026-04-05-new-math-functions-design.md  |
