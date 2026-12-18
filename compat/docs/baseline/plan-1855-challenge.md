# Challenge of the #1855 baseline and plan

Role: plan challenger on PR #2686 / branch `cursor/mathjs-1530-baseline-1855-2e98`.
Planner docs were not edited. Repro scripts live in `compat/docs/baseline/challenge/`.
This run used Node `v22.23.5`, mathjs sources `0f5c9095c38db71180a175990c73407db4a0db70` at `/tmp/mathjs-15.3.0`, and a fresh `bunx turbo build --filter=@danielsimonjr/mathts-compat` of this branch (runtime identical to `main` `5d7a1613` for these numbers).

**Verdict: NEEDS FIXES**

| Severity | Count |
| -------- | ----: |
| blocker  |     0 |
| major    |     6 |
| minor    |     5 |

## Findings

### F1. Manifest vs full-tree headline is real, but the planner's explanation is incomplete

**Severity:** major

**Evidence.** Re-ran both commands:

```
MATHJS_SOURCE_ROOT=/tmp/mathjs-15.3.0 node compat/scripts/run-mathjs-unit-oracle.mjs all
# 311 classified, 291 covered, 20 inapplicable
# suites: 2010+820+204+996+130+2279+15+44+4 = 6502 passing / 18 pending / 0 failing, exit 0

MATHJS_SOURCE_ROOT=/tmp/mathjs-15.3.0 node compat/scripts/run-mathjs-unit-suite.mjs --out /tmp/mathjs-unit-suite.json --jobs 4
# 311 files: 291 ran, 18 not-applicable, 2 crashed-at-import
# 6489 passing, 21 pending, 0 failing, 3 internal, exit 1
```

The identity that actually produces 13 fewer passing tests is:

`6502 − 93 + 63 + 16 + 1 = 6489`

| Effect                                                                                                       |         Tests | Direction                              |
| ------------------------------------------------------------------------------------------------------------ | ------------: | -------------------------------------- |
| `add.test.js` / `gcd.test.js` / `subtract.test.js` in both `arithmetic1787` (named) and `matrix` (default)   | 25+34+34 = 93 | counted twice in the manifest **sum**  |
| `resolve.test.js` imports `simplify.test.js`; the per-file full-tree sum counts those 63 passing tests again |            63 | counted twice in the **full-tree** sum |
| `publicUtils1855` greps 4 tests; isolated `factory.test.js`+`map.test.js` pass 3+17 = 20                     |            16 | present only in the full-tree sum      |
| `eigs1855` excludes `"eigs diagonalizes matrix with bigNumber"`; the full-tree file reports 16 passing       |             1 | present only in the full-tree sum      |

Pending: `18 + 2` (`factory.test.js` `it.skip` not in the grep) `+ 1` (the same simplify skip reported again via `resolve.test.js`) `= 21`.

Script: `compat/docs/baseline/challenge/reconcile-oracle-counts.mjs` (predicted passing and pending both match).

Nothing was dropped from the 291 public files. The 20 inapplicable files still fail at import (18 refused internals, 2 missing named internals `arraySize` / `digits`). The 3 “internal” assertions inside `factory.test.js` / `map.test.js` are loader refusals of `isFactory` / `sortFactories` / `assign`, not numeric mismatches. The excluded eigs case **passes** when run; it is not a hidden public-API failure.

**Correction.** Replace the one-sentence double-count note with the four-term identity above. State that full-tree pending 21 is not 21 distinct upstream skips (one title is duplicated; two factory skips are omitted from the pinned grep). Keep the eigs exclusion reason, but record that the test currently passes against compat.

### F2. WP3 root causes are stale; the remaining #2432 gaps are different

**Severity:** major

**Evidence.** `compat/docs/baseline/challenge/wp3-stale-probes.mjs` on this build:

| Claim in `plan-1855.md` WP3                                               | Live result vs mathjs 15.3.0           |
| ------------------------------------------------------------------------- | -------------------------------------- |
| `new compat.ConstantNode(2).constructor === compat.ConstantNode` is false | **true** on named, default, and mathjs |
| Fresh `Complex` enumerates an extra own `type`                            | **false**; both are `['re','im']`      |

The live remaining #2432 gaps (same probe, matching issue #2432's 2026-12-07 table):

- Named `DenseMatrix`: `Object.getPrototypeOf(instance) === DenseMatrix.prototype` is **false** (true on `create(all)` and mathjs).
- `Object.keys(new SparseMatrix([[1]]))` omits mathjs's `isZero` / `isZero_Full` and uses a different order.
- `Object.getOwnPropertyNames(unit('5 cm'))` still has `cycles` and `_exactSI`.

**Correction.** Rewrite WP3's root-cause and acceptance around those three families. Do not spend a work package re-fixing ConstantNode / Complex `type`.

### F3. WP7's shim-port audit is incomplete vs the thin-shim rule

**Severity:** major

**Evidence.** `compat/docs/baseline/challenge/missed-shim-ports.mjs` plus grep. WP7 names linalg / statistics / geometry / matrix model / BigNumber. It does **not** name:

| File                                                                       | What it still implements                            | Native owner to name                                           |
| -------------------------------------------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------- |
| `compat/src/mathjs-linalg/typed.ts`                                        | statement-for-statement port of mathjs `typed.js`   | `@danielsimonjr/mathts-core` `createMathTSTyped` / `mathTyped` |
| `compat/src/mathjs-dispatch-order.ts`                                      | a second dispatch-order table                       | same typed-function layer                                      |
| `compat/src/partition-select-core.ts`                                      | MathJS two-way quickselect (native order differs)   | `functions` `partitionSelect`                                  |
| `compat/src/mathjs-compat-pow.ts`                                          | port of complex.js `pow`/`logHypot`                 | `core` `Complex` / `functions` `pow`                           |
| `compat/src/mathjs-solveode.ts`                                            | ODE adapter beside native `solveODE`                | `functions` `solveODE`                                         |
| `compat/src/mathjs-unit.ts`                                                | Unit.UNITS / isValuelessUnit table                  | `core` Unit                                                    |
| `compat/src/mathjs-complex*.ts`                                            | Complex class/prototype wrapping                    | `core` `Complex`                                               |
| `compat/src/compat-dense-construction.ts`, `compat-sparse-construction.ts` | named matrix constructors (the #2432 prototype bug) | `matrix` `DenseMatrix`/`SparseMatrix`                          |
| `compat/src/gamma.ts`                                                      | extra BigNumber integer gate around native `gamma`  | `functions` `gamma`                                            |

#2669's own audit already said slu, the matrix-model/sparse classes, and geometry beyond `intersect`/`distance` were **not measured**. WP7 still treats those rows as ready to replace.

**Correction.** Extend the WP7 table with the files above. For each row, name the native symbol and whether #2669 classified it identical / rarely differs / differs by design / unmeasured. Do not plan to delete `typed.ts` until a key-set+oracle row exists. Split “measure then delegate” from “rename mathjs in identifiers” (#2669 part 3 is absent from the plan).

### F4. #1855 remaining named-export acceptance is not a work package

**Severity:** major

**Evidence.** Tracker #1855 still has an unchecked acceptance item: iterate `Object.keys(compat)` minus `internal-names.generated.ts` and compare each export to `compat.default[name]` and `mathjs[name]` by kind, constructor, `length`, and `name`. The 2026-12-07 audit on the issue says that test does not exist. WP1 only fills signature-key witnesses for **typed** functions (1,833 → 2,048). That does not cover classes, factories (`create*` / `*Dependencies`), or constants.

**Correction.** Add a WP (or extend WP1/WP3) whose acceptance is that exact key walk, next to `named-instance-pool.test.ts`, reusing `buildPool`/`sweepPool` for callables.

### F5. Packed NodeNext consumer numbers were not reproduced here; the 94-name scan was

**Severity:** major (completeness of the baseline claim)

**Evidence.**

- `cd compat && bunx tsc --noEmit && bunx tsc -p tsconfig.test.json`: exit 0 (matches).
- `compat/docs/baseline/challenge/nodenext-type-scan.mjs`: 94 capitalized `export type|interface|class|enum|namespace` names from `node_modules/mathjs/types/index.d.ts`, 45 errors (22× TS2724 `*Ctor`, 23× TS2614 missing members). The 23 names match the JSON `reportedAsValueNotType` list. TS2614's “Did you mean to use import default” is a misleading diagnostic: those names are **absent**, not value/type merges. The plan prose already says that; the JSON field name does not.
- `node tools/test/consumer-typecheck.mjs --module-resolution=NodeNext --skip-build` was **not** re-run: this VM only built the compat turbo graph, not all 24 packed packages. The baseline's “24 packages, 34 entry points, 3,973 callable-export assertions, 0 unexpected errors” is therefore unverified on this machine.

**Correction.** Label the packed-consumer row “not re-run on this SHA” or re-run it after a full `bun run build`. Rename `reportedAsValueNotType` to `absentTs2614`. WP2 should keep `MathJsInstance` as an interface (already true) and treat `*Ctor` aliases as optional unless a mathjs consumer import is shown.

### F6. Overload witnesses 1,833 / 2,048 and the mathjs oracle compare are real

**Severity:** minor (confirmed; no correction to the count)

**Evidence.** `compat/docs/baseline/challenge/count-overload-witnesses.mjs`:

- mathjs 15.3.0, named compat, `compat.default`, and `create(all)` each have 240 typed functions and 2,048 signature keys; key-set diffs are 0.
- JSON witness files plus `named-overload-witnesses.json` hold 1,833 unique keys; 215 keys have no witness; extras vs mathjs: 0.
- `named-instance-pool.test.ts` builds `expected` from `result(mathjs)` (devDependency `mathjs@15.3.0`) and asserts named + default `toBe(expected)`. The first table uses `surfaces = [mathjs, compat, compat.default]` and `values.slice(1).toEqual([values[0], values[0]])`.

No change to the 1,833 figure. WP1's “untested, not mis-dispatched” remains unverified until those 215 keys have operands.

### F7. Closed issues are correctly out of scope; open tracker list is incomplete

**Severity:** minor

**Evidence.** `#2620`, `#2497`, `#2528` are **closed**. Do not reopen them. `#2484`, `#2432`, `#2416`, `#2410`, `#2641`, `#2669`, `#2671` are open and in the plan.

Missing from the ordered packages relative to #1855 / #2669:

- The named-export key walk (F4).
- #2669 part 3 (file/symbol rename, with the correction that `MathJsInstance` / `MathJsFunctionName` must **not** be renamed).
- #2669's dependency on #2682 (`functions/src/native/` layer) before splitting statistics/geometry packages — WP7 part 2 will otherwise move twice.
- #2410's extra holed-BigNumber methods (`toNumber`, `abs`, `sqrt`, …) if the tracker is not closed after the existing tests. WP5 says close #2410 if those files pass; that is the original issue text, not the later method table.

**Correction.** Add a one-line “out of scope / follow-up” list for #2669 part 3 and #2682. Keep #2620/#2497/#2528 closed.

### F8. WP1 treating every remaining key as a shim gap overstates drop-in risk

**Severity:** minor

**Evidence.** Unwitnessed keys include `evaluate`/`compile`/`parse`/`derivative` Node/Map forms, `random`/`pickRandom` (non-deterministic), `chain()`, `add(any,any)`, and several `set*` collection forms. The mocha unit tree already passed those public functions with 0 failures. A missing **pool** witness is not a known behavioral miss.

**Correction.** Split WP1 into (a) keys with no mocha coverage, (b) keys mocha already exercises, (c) keys that cannot have a deterministic witness (`random*`). Do not block drop-in on filling `random()`.

### F9. Ordering: WP7 vs WP3 vs native matrix multiply

**Severity:** minor

**Evidence.** WP3 says land reflection assertions first, then WP7. The named DenseMatrix prototype bug lives in `compat-dense-construction.ts`, which WP7 also wants to delete in favor of native `DenseMatrix`. Doing WP7 first without the WP3 assertions would lose the only pin of the current bug. The plan's order is right; it should name that file.

WP7's multiply row names `matrix/src/operations/lu.ts` etc. Native WASM multiply is `backendManager.multiply` (`matrix/src/config.ts` 13,824 flops). `compat/src` still has no `backendManager` import. #2669 acceptance requires that path. WP7 should say “delegate number-only multiply without −0 through `backendManager.multiply` after `initialize()`”, not only `lu.ts`.

### F10. No planned weakening of tolerances, floors, or `any`/`ts-ignore`

**Severity:** minor (positive check)

**Evidence.** The plan text forbids tolerance changes (WP1), `any` and casts to force `instanceof` (WP3), and changing combinatorics/dogfood assertions (WP6). This PR adds no runtime code. No finding of a planned coverage-floor drop.

**Correction.** None. Keep that language in each WP acceptance.

### F11. Baseline NodeNext JSON mis-labels 23 absences as “value not type”

**Severity:** minor

**Evidence.** F5: all 23 TS2614 names fail `has no exported member`. None are “refers to a value”. The 22 TS2724 names are the `*Ctor` / helper aliases.

**Correction.** Relabel in the JSON; WP2 already describes this correctly.

## What was confirmed without challenge

- Pinned manifests: 6,502 / 18 / 0 on 291 files, 20 inapplicable, 311 classified.
- Full tree: 6,489 / 21 / 0 / 3 internal; exit 1 only from the two import crashes already on the inapplicable list.
- Witnesses compare to real mathjs 15.3.0.
- compat `tsc` + `tsconfig.test.json` exit 0.
- Zero mocha failures; inapplicable classification did not hide a failing public test on this run.

## Scripts

| Script                                   | What it shows                      |
| ---------------------------------------- | ---------------------------------- |
| `challenge/reconcile-oracle-counts.mjs`  | 6502↔6489 identity                 |
| `challenge/count-overload-witnesses.mjs` | 240 / 2048 / 1833 / mathjs compare |
| `challenge/nodenext-type-scan.mjs`       | 94 names, 45 errors                |
| `challenge/wp3-stale-probes.mjs`         | WP3 claims vs live #2432 remainder |
| `challenge/missed-shim-ports.mjs`        | ports missing from WP7             |

## Review resolution

Reviewer checked the identity arithmetic (`6502 − 93 + 63 + 16 + 1 = 6489`), the WP3 claims against the challenge probe script, the shim files named in F3 (headers and native imports), the #1855 acceptance text, the JSON field `reportedAsValueNotType`, and issue #2669's audit classes. Packed `consumer-typecheck.mjs` was not re-run; the baseline now says so.

| Finding | Resolution                                                                                                                                                                                                                                                                                                                                                                                             |
| ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| F1      | ACCEPTED. Baseline md and JSON now state `6502 − 93 + 63 + 16 + 1 = 6489`, the pending identity `18 + 2 + 1 = 21`, and that the excluded eigs BigNumber case passes.                                                                                                                                                                                                                                   |
| F2      | ACCEPTED. WP3 is only the named DenseMatrix prototype, SparseMatrix `isZero` / `isZero_Full` keys, and Unit `cycles` / `_exactSI`. ConstantNode and Complex `type` are recorded as already matching.                                                                                                                                                                                                   |
| F3      | ACCEPTED. WP7 names `typed.ts`, dispatch order, `partition-select-core.ts`, `mathjs-compat-pow.ts`, `mathjs-solveode.ts`, `mathjs-unit.ts`, the three `mathjs-complex*` files, dense/sparse construction, and `gamma.ts`, each with the native symbol and a #2669 class. `typed.ts` is not deleted until a key-set and oracle row exist. Part 1 (measure then delegate) is split from part 3 (rename). |
| F4      | ACCEPTED. WP9 is the `Object.keys(compat)` walk minus `internal-names.generated.ts`, beside `named-instance-pool.test.ts`, reusing `buildPool` / `sweepPool`.                                                                                                                                                                                                                                          |
| F5      | ACCEPTED. Packed consumer 3,973 is labeled not re-run and `liveGate: false`. JSON field is `absentTs2614`. WP2 keeps `MathJsInstance` as an interface and treats `*Ctor` aliases as optional unless a consumer import is shown.                                                                                                                                                                        |
| F6      | ACCEPTED. No change to 1,833 / 2,048. WP1 still says the 215 keys are unwitnessed, and it no longer treats that as proof they are mis-dispatched.                                                                                                                                                                                                                                                      |
| F7      | ACCEPTED. #2620, #2497, and #2528 stay closed. The plan lists #2669 part 3 and #2682 as follow-ups. WP5 includes the later holed-BigNumber methods before #2410 can close.                                                                                                                                                                                                                             |
| F8      | ACCEPTED. WP1 splits the 215 keys into no mocha coverage, mocha already green, and non-deterministic `random*`. Drop-in is not blocked on `random()`.                                                                                                                                                                                                                                                  |
| F9      | ACCEPTED. Order puts WP3's `compat-dense-construction.ts` assertion before WP7 edits that file. Multiply delegates through `backendManager.multiply` after `initialize()` for number-only inputs without −0.                                                                                                                                                                                           |
| F10     | ACCEPTED. No correction was required. The plan states in the introduction and in each package that tolerances, thresholds, coverage floors, `any`, forcing casts, and `ts-ignore` stay out.                                                                                                                                                                                                            |
| F11     | ACCEPTED. Same JSON rename as F5. The 23 names are missing members.                                                                                                                                                                                                                                                                                                                                    |
