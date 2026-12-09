# WP3b challenge (PR #2690, remaining #2432 reflection)

Role: B-Team challenger on branch `cursor/compat-wp3b-reflection-a7c3`. Pinned oracle: mathjs 15.3.0. Live probes: `compat/docs/baseline/challenge/wp3b-live-probe.mjs` and `wp3b-live-probe2.mjs`. Regression file: `compat/tests/parity/wp3b-challenge.test.ts`.

**Verdict: FIXES LANDED for F1–F2; remaining rows are leftover native surface (F3–F6)**

| Severity |                     Count |
| -------- | ------------------------: |
| blocker  |                         0 |
| major    |                 2 (fixed) |
| minor    | 4 (leftover / documented) |

The WP3b probe (`compat/docs/baseline/wp3b-probe.md`) is accurate on the rows it names. The after table matches a live `create(all)` / named / default run for prototype inheritance, foreign `instanceof Matrix`, BigNumber writable `prototype` and own static names (including `atan2`), and Fraction public-prototype own names. Two rows the probe left out still differed from mathjs 15.3.0; those are F1 and F2.

## Severity table

| ID  | Topic                                                                                         | Severity | Status   |
| --- | --------------------------------------------------------------------------------------------- | -------- | -------- |
| F1  | `create(all)` Dense/Sparse own static names (`fromNative` extra; `_swapRows` / `_forEachRow`) | major    | fixed    |
| F2  | Subclassed `BigNumber` instance `constructor` is the subclass, not `Decimal`                  | major    | fixed    |
| F3  | BigNumber `[[Prototype]]` is native helpers, then `Function.prototype`                        | minor    | leftover |
| F4  | Named `DenseMatrix` / `SparseMatrix` still own factory statics mathjs does not                | minor    | leftover |
| F5  | `create(all)` dense/sparse `prototype` is non-writable (class)                                | minor    | leftover |
| F6  | Fraction extra prototype holds `numerator` / `denominator` / `multiply`                       | minor    | leftover |

## Findings

### F1. `create(all)` matrix constructors did not match mathjs own static names

**Severity:** major (fixed)

**Evidence.** mathjs 15.3.0 `create(all)`:

```
DenseMatrix own names: length, name, prototype, diagonal, fromJSON, _swapRows
SparseMatrix own names: length, name, prototype, fromJSON, diagonal, _forEachRow, _swapRows
```

Before the fix, compat `create(all)` DenseMatrix owned `fromNative` and inherited `_swapRows`. SparseMatrix inherited `_forEachRow` and `_swapRows` from the bridge class, so `Object.getOwnPropertyNames` omitted them.

`typeof create(all).DenseMatrix._swapRows` was already `'function'` (inherited). LU still worked. Reflection and `Object.hasOwn` did not match mathjs. The probe file listed those helpers as “mathjs keeps a few non-enumerable helpers” — on mathjs 15.3.0 they are **own and enumerable**.

**Fix.** `withMatrixOwnership` copies `_forEachRow` then `_swapRows` as own enumerable data properties. `wrapCompatDenseMatrixClass` no longer installs `fromNative` as an own result wrapper (it stays on the bridge class). `ownMatrixResults` marks `diagonal` enumerable, matching mathjs.

**Repro.** `compat/tests/parity/wp3b-challenge.test.ts` → `create(all) DenseMatrix and SparseMatrix own static names match mathjs`.

### F2. Subclassed BigNumber `constructor` was the subclass

**Severity:** major (fixed)

**Evidence.** `class Sub extends BigNumber {}; const x = new Sub(2)`:

| Library         | `Object.getPrototypeOf(x) === Sub.prototype` | `x instanceof Sub` | `x.constructor`         |
| --------------- | -------------------------------------------- | ------------------ | ----------------------- |
| mathjs 15.3.0   | true                                         | true               | `Decimal` (the factory) |
| compat (before) | true                                         | true               | `Sub`                   |

decimal.js does `x.constructor = Decimal` in the constructor (`decimal.js` around the `function Decimal(v)` body). Compat `makeDecimalFieldsMutable` copies `value.constructor` (the subclass) onto the instance. The instance `Decimal` class then wrote `new.target` for subclasses.

**Fix.** The published Decimal shell assigns `instance.constructor` to the public constructor after `construct`. The per-instance class always assigns `Callable` (the same shell).

**Repro.** Challenge test `subclassed BigNumber instances keep the Decimal constructor like mathjs`.

### F3. BigNumber `[[Prototype]]` is not `Function.prototype`

**Severity:** minor (leftover; named in the WP3b after table)

**Evidence.** mathjs: `Object.getPrototypeOf(BigNumber) === Function.prototype`. Compat: one parent object holding native helpers (`fromNumber`, …), then `Function.prototype`. Own static names still match. The probe documents this as the native helper shelf.

### F4. Named Dense/Sparse extra factory statics

**Severity:** minor (leftover; named in the probe)

**Evidence.** Named `DenseMatrix` still owns `fromArray`, `fromFlat`, `zeros`, `ones`, `identity`, `diag`, `fill`, `random`. Named `SparseMatrix` still owns `validate`, `fromDense`, `fromCOO`, `zeros`, `identity`, `diag`. `create(all)` does not. mathjs named and `create(all)` share the smaller list. `fromJSON` / `diagonal` on the **named** export are non-enumerable class fields; mathjs assigns them enumerable. Out of the audited #2432 after table.

### F5. `create(all)` `prototype` descriptor writable: false

**Severity:** minor (leftover)

**Evidence.** mathjs constructors are functions (`prototype` writable true). Compat `create(all)` dense/sparse still go through class constructors, so `prototype` is non-writable. `Matrix` on both libraries is writable true.

### F6. Fraction hidden prototype vs mathjs `Object.prototype`

**Severity:** minor (leftover; own names already match)

**Evidence.** `Object.getOwnPropertyNames(Fraction.prototype)` matches mathjs (`s`, `n`, `d`, methods, `type`, `isFraction`, `toJSON`). Compat inserts a parent with `numerator`, `denominator`, `multiply` so those names are not own on the public prototype.

mathjs 15.3.0: `Object.getPrototypeOf(Fraction.prototype) === Object.prototype`, and `new Fraction(1, 2).numerator` is `undefined`. Compat: the extra parent makes `numerator` a bigint getter. Lookup therefore **adds** properties mathjs does not resolve. Hiding them from `getOwnPropertyNames` is the WP3b contract; deleting them would drop the core Fraction accessors on the shim class.

## Probe claims that held

Live Node against `compat/dist` and `mathjs@15.3.0`:

- `Object.getPrototypeOf(DenseMatrix.prototype) === Matrix.prototype` (named, default, `create(all)`).
- Same for `SparseMatrix`.
- Prototype own-name lists for Dense/Sparse match mathjs on those surfaces.
- `new A.DenseMatrix instanceof B.Matrix` is false for two `create(all)` factories, same as mathjs.
- Same-factory `instanceof` stays true.
- Complex / Fraction foreign `instanceof` stays true; BigNumber / Unit stay false.
- BigNumber own static names include `atan2`; `prototype` is writable on the published function shell.
- Sparse `Object.keys(new SparseMatrix([[1]]))` and Unit omitting `cycles` / `_exactSI` remain as WP3 left them.

## Forbidden patterns

No new `any`, `as any`, `as unknown as`, `@ts-ignore`, `@ts-expect-error`, or `.skip` in the challenge tests or the F1/F2 fixes.

## Bundle

`compat/dist/index.js` after the F1/F2 edits is 929310 bytes (`ceilingFor` **933888**). The ceiling was not raised.
