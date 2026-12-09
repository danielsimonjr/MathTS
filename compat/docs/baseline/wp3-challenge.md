# WP3 challenge (PR #2689, #2432 constructor/prototype reflection)

Role: B-Team code challenger on branch `cursor/compat-wp3-reflection-61cc`, head recorded at commit time. Pinned oracle: mathjs 15.3.0 (`0f5c9095c38db71180a175990c73407db4a0db70`). Implementation was not changed.

**Verdict: NEEDS FIXES**

| Severity | Count |
| -------- | ----: |
| blocker  |     1 |
| major    |     4 |
| minor    |     3 |

Probe file: `compat/tests/parity/wp3-challenge.test.ts` (failing cases are the evidence). Live Node probe of `compat/dist` vs `mathjs` 15.3.0.

## Severity table

| ID  | Topic                                                                          | Severity |
| --- | ------------------------------------------------------------------------------ | -------- |
| F1  | Named `SparseMatrix` prototype identity                                        | blocker  |
| F2  | Sparse `Object.keys` order after clone / ops / JSON                            | major    |
| F3  | Named `DenseMatrix(rows, cols)` vs mathjs + `isMatrix` mutation                | major    |
| F4  | Boxed `class Sub extends DenseMatrix` prototype is not `Sub.prototype`         | major    |
| F5  | Sparse key reorder in `functions` is a workaround, not mathjs assignment order | major    |
| F6  | `_exactSI` writes gated with `hasOwn` in functions/compat                      | minor    |
| F7  | Bundle-budget bump                                                             | minor    |
| F8  | `remez-pm` still compares full CSC; source vs dist `isZero` identity           | minor    |

## Findings

### F1. Named `SparseMatrix` prototype is still not `SparseMatrix.prototype`

**Severity:** blocker

**Evidence.** WP3 acceptance requires named dense prototype identity. The PR fixed that for `DenseMatrix` by replacing the named target's `prototype` with the owned result prototype. Named `SparseMatrix` was not given the same pin.

On `compat/dist` (named export):

```
Object.getPrototypeOf(new SparseMatrix([[1]])) === SparseMatrix.prototype  // false
```

The same identity is **true** on `create(all)` and on mathjs 15.3.0 (named and `create(all)`). `instanceof` and `.constructor` still pass because of ownership wrapping. Clone, `add`, `fromJSON`, and `reviver` on the named export also have `proto === false`.

**Repro.** `compat/tests/parity/wp3-challenge.test.ts` → `named SparseMatrix instances use SparseMatrix.prototype`.

### F2. Forced CSC key order matches `new SparseMatrix([[1]])` only, not clone / ops / fromJSON

**Severity:** major

**Evidence.** mathjs 15.3.0 `SparseMatrix` assignment order is path-dependent:

- From a nested array (`new SparseMatrix([[1,0],[0,2]])`):
  `_values, _index, _ptr, _datatype, zero, isZero, _size, isZero_Full`
- From CSC storage (`clone`, `map`, `add`, `multiply`, `transpose`, `fromJSON`, JSON `reviver`):
  `_values, _index, _ptr, _size, _datatype, zero, isZero, isZero_Full`

(`src/type/matrix/SparseMatrix.js`: array path writes `_datatype` / `zero` / `isZero` before `_size`; CSC path writes `_size` then `_datatype` then `zero` / `isZero` then `isZero_Full`.)

`functions/src/factories/matrix-bridge.ts` deletes and redefines a **single** order on every construction. Compat therefore keeps the array-construction order after clone, ops, and JSON. That is the opposite of mathjs for those paths.

`isZero` / `isZero_Full` do **not** leak into `JSON.stringify` / `toJSON` on either library. Node `deepEqual` / `deepStrictEqual` of a matrix and its `clone()` hold, because both sides share the same function references.

**Repro.** Challenge test `SparseMatrix Object.keys order after clone, ops, and fromJSON matches mathjs`.

### F3. Named numeric `DenseMatrix(2, 2)` is an extra overload that mutates subclass prototypes

**Severity:** major

**Evidence.** mathjs 15.3.0 treats the second argument as a datatype string: `new DenseMatrix(2, 2)` throws `Invalid datatype: 2`. The named compat export takes the native dimension overload instead:

- `Object.getPrototypeOf(new DenseMatrix(2, 2)) === DenseMatrix.prototype` is **false** (native `DenseMatrix.prototype`).
- `instanceof` named `DenseMatrix` is **true** only because the PR installs `Symbol.hasInstance` on **`@danielsimonjr/mathts-matrix`'s** `DenseMatrix` (global native class).
- `isDenseMatrix` is true; `.constructor` is not the named export.

Worse, constructing `class Sub extends DenseMatrix {}; new Sub(2, 2)` **writes enumerable `isMatrix: false` onto `Sub.prototype`**. mathjs never does that. `create(all)` still throws like mathjs.

**Repro.** Challenge tests `named DenseMatrix(2, 2) matches mathjs` and `numeric subclass of named DenseMatrix does not write isMatrix`.

This is a workaround for boxed-vs-native prototype identity, not a root-cause fix of the named constructor's result prototype.

### F4. Boxed subclass instances are not `Sub.prototype`

**Severity:** major

**Evidence.** `class Sub extends DenseMatrix; new Sub([[1,2],[3,4]])`:

- mathjs: `Object.getPrototypeOf(m) === Sub.prototype`
- named compat: **false**; the instance sits on a `boxedSubclassPrototype` proxy whose `[[Prototype]]` is `Sub.prototype`

`instanceof Sub` is still true. Drop-in code that pins `getPrototypeOf` to the user class fails.

**Repro.** Challenge test `boxed subclass of named DenseMatrix keeps Sub.prototype as [[Prototype]]`.

### F5. `matrix-bridge` own-key rewrite and Unit hiding: workaround vs root cause

**Severity:** major (sparse rewrite); Unit hiding is closer to root cause

**Evidence.**

- Sparse: mathjs assigns `zero` / `isZero` / `isZero_Full` as own fields during construction (`getzisZ` + `this.isZero_Full = isZero`). The bridge already had prototype methods; the PR copies them onto the instance and **reorders every own key** with delete + `defineProperty`. That is not the mathjs assignment sequence (F2). It also copies `isZero` as a plain method, not the typed-function object mathjs stores (`signatures` / `_typedFunctionData` on the named `isZero` in mathjs inspect).
- Unit: gating `storeExactSI` / `storeCycles` on `useExactScales` in `core/src/types/unit/Unit.ts` is the right place for the compat class (`useExactScales === false`). `Object.getOwnPropertyNames` on `unit('5 cm')` after clone, `to()`, add, multiply, evaluate, `fromJSON`, and reviver matches mathjs (no `cycles` / `_exactSI`). Hz → `rad / s` still works on compat. Residual `if (Object.hasOwn(res, '_exactSI'))` in `functions/src/typed/arithmetic.ts`, `functions/src/typed/complex.ts`, and `compat/src/patch-unit-denormalize.ts` are follow-on workarounds so a write of `undefined` does not re-create the own name.
- Dense named proto pin (replace `denseTarget.prototype` with the owned result prototype) is a real fix for boxed `new DenseMatrix([[1]])`. `Symbol.hasInstance` on the native class and `isMatrix` injection are extra machinery for the numeric overload (F3).

**Perf.** The sparse constructor now delete+redefines eight properties on every `new` / `clone` / `map` / factory result. That is extra hidden-class churn versus writing fields in order once. Not measured in this challenge. Bundle: see F7.

### F6. Exact-scale core `Unit` still has the names; functions only skip writes when `hasOwn`

**Severity:** minor

**Evidence.** `storeExactSI` / `storeCycles` no-op when `useExactScales` is false; the exact-scale factory still stores both. Public compat units match mathjs. A core exact-scale unit that went through `unitAddSub` / `conj` without an own `_exactSI` would no longer get a cleared field; that is only a behavior change for objects that never had the own name. No failing numeric unit sample showed a value mismatch (`toNumeric('m')`, add string).

### F7. `tools/test/bundle-budget.json` is a `ceilingFor` refresh of measured output

**Severity:** minor

**Evidence.** Project rule: no widening without root cause. The budget file is a **ceiling** (`ceilingFor` in `tools/test/check-bundle-budget.mjs`), not a golden byte count. After `bun run build` on this head:

- `compat/dist/index.js` live **923508** bytes → `ceilingFor` **933888** (the recorded value). Old ceiling **925696** was exceeded by the dense proxy / `hasInstance` code.
- `core/dist/index.js` recorded **327936 → 335872**. `node tools/test/check-bundle-budget.mjs` exits 0 (62 files match). That is the documented “growth past a ceiling updates this file in the same PR” process, tied to the Unit helpers and compat constructor, not an unmeasured pad.

Not a blocker. Still not a substitute for measuring the sparse delete/redefine (F5).

### F8. `functions/tests/remez-pm.test.ts` still compares full CSC storage

**Severity:** minor (not a weakened assertion)

**Evidence.** The test still `toEqual`s two sparse matrices from **the same** `dist` import (`remezBuilt` vs `sparse(...)`). That compares `_values` / `_index` / `_ptr` / `_size` plus own `isZero` function identity. It was not reduced to `toArray()`. The comment is accurate: source `remez` vs `dist` `sparse` used to fail because `isZero` is now an own function object per module copy. That is a symptom of F5 (own function fields), not a silent loss of CSC comparison.

### Forbidden patterns in the WP3 delta

No new `any`, `as any`, `@ts-ignore`, `@ts-expect-error`, or `.skip` in the implementation files of this PR. Pre-existing `as unknown as` in `constructors-without-new.ts` / `Unit.ts` / `matrix-bridge.ts` was not introduced here. Challenge tests avoid those patterns.

## What already matches mathjs 15.3.0

- Boxed named `DenseMatrix([[…]])`: prototype, `instanceof`, `.constructor`, `isDenseMatrix`, add / multiply / transpose / clone / map / subset, `toJSON` / `fromJSON` / reviver. `create(all)` already matched.
- Unit own names omit `cycles` / `_exactSI` on the paths above; JSON and arithmetic strings match.
- Sparse `isZero` does not appear in JSON; clone deep-equals the original.
- ConstantNode constructor and Complex `Object.keys` (out of scope; already matched).

## Oracle

```
MATHJS_SOURCE_ROOT=/tmp/mathjs-15.3.0 node compat/scripts/run-mathjs-unit-oracle.mjs all
```

This head: 311 files classified (291 covered, 20 inapplicable). All 9 manifests passed.

| Suite           |  Passing | Pending |
| --------------- | -------: | ------: |
| extended1855    |     2010 |       3 |
| matrix          |      820 |       4 |
| unit1784        |      204 |       1 |
| arithmetic1787  |      996 |       4 |
| algebra1790     |      130 |       1 |
| expression1786  |     2279 |       5 |
| eigs1855        |       15 |       0 |
| json1869        |       44 |       0 |
| publicUtils1855 |        4 |       0 |
| **sum**         | **6502** |  **18** |

0 failing. Matches baseline 6,502 / 18 / 0. Challenge tests are bun/vitest only and are not in that mocha tally (5 failing, 3 passing by design).

## Review resolution

Independent check against mathjs 15.3.0 (`0f5c9095`) and the challenge probes. Every finding is accepted. The probes stay in `compat/tests/parity/wp3-challenge.test.ts` with the same assertions; they pass after the construction fixes.

| Finding | Verdict  | Change                                                                                                                                                                                                                                                                                                                                                         | Evidence                                                                                                                                                                    |
| ------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1      | ACCEPTED | Named `SparseMatrix` pins `target.prototype` to the prototype of an owned bridge instance (`compat/src/compat-sparse-construction.ts`), the same object `ownCompatMatrixResult` installs. `create(all)` was already that object.                                                                                                                               | `wp3-challenge.test.ts` prototype identity on `new SparseMatrix`, clone, add, `fromJSON`, and reviver, for the named export and `create(all)`.                              |
| F2      | ACCEPTED | `BridgeSparseMatrix` fields are `declare` (erased), then assigned in mathjs order: array path `_values, _index, _ptr, _datatype, zero, isZero, _size`; CSC / empty / clone path `_values, _index, _ptr, _size, _datatype, zero, isZero, isZero_Full`. `zero` / `isZero` are shared function values so `deepEqual` of a clone still holds. No post-hoc reorder. | Same probe: `Object.keys` after construct, clone, add, multiply, transpose, map, `fromJSON`, and reviver match the mathjs oracle.                                           |
| F3      | ACCEPTED | Named `new DenseMatrix(2, 2)` throws `Invalid datatype: 2`. The numeric second argument is forwarded to `NativeDenseMatrix` only when `new.target` is a subclass, and that path does not define `isMatrix` on the subclass prototype. `Symbol.hasInstance` is not installed on the native class.                                                               | Probe `named new DenseMatrix(2, 2) throws…` and the numeric subclass case. `named-dense-constructor.test.ts` and `named-matrix-constructor-guard.test.ts` expect the throw. |
| F4      | ACCEPTED | Boxed construction forwards `newTarget` into `CompatDense`, so `[[Prototype]]` is `Sub.prototype`. The `boxedSubclassPrototype` proxy is gone. The named export stays a proxy so statics (`fromArray`, `fromJSON`, `fromDense`) and the CSR sparse overload remain callable; no extra wrapper was added.                                                       | Probe `class Sub extends DenseMatrix` with `[[1, 2], [3, 4]]`: prototype, `instanceof Sub`, `instanceof DenseMatrix`.                                                       |
| F5      | ACCEPTED | The delete-and-redefine block in `functions/src/factories/matrix-bridge.ts` is gone. Key order comes from the assignment paths above. `storeExactSI` / `storeCycles` stay no-ops when `useExactScales` is false.                                                                                                                                               | Grep: no `delete this._datatype` reorder. Core `Unit` tests and `wp3-challenge` unit enumeration still pass.                                                                |
| F6      | ACCEPTED | `Unit.prototype.clearExactSI` is a non-enumerable method that closes over `storeExactSI`. `unitAddSub` and complex `conj` call it instead of `hasOwn(_exactSI)` writes. The denormalize multiply path does the same.                                                                                                                                           | `Object.keys(Unit.prototype)` is unchanged (method is non-enumerable). Core unit tests (74) pass.                                                                           |
| F7      | ACCEPTED | Re-measured after the fixes. `compat/dist/index.js` is 922208 bytes; `ceilingFor(922208)` is still 933888, the recorded ceiling. The ceiling is not lowered, because that would not match the measured bytes, and it is not raised.                                                                                                                            | `node tools/test/check-bundle-budget.mjs` exits 0 (62 files).                                                                                                               |
| F8      | ACCEPTED | `functions/tests/remez-pm.test.ts` still deep-equals full CSC storage, including key order from the natural CSC path. No assertion was widened.                                                                                                                                                                                                                | That file: 10 tests passed.                                                                                                                                                 |
