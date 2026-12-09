# WP3b challenge (PR #2690, remaining #2432 reflection)

Role: B-Team challenger on branch `cursor/compat-wp3b-reflection-a7c3`. Pinned oracle: mathjs 15.3.0. Live probes: `compat/docs/baseline/challenge/wp3b-live-probe.mjs` and `wp3b-live-probe2.mjs`. Regression file: `compat/tests/parity/wp3b-challenge.test.ts`.

**Verdict: F1–F8 fixed**

| Severity | Count |
| -------- | ----: |
| blocker  |     0 |
| major    |     4 |
| minor    |     4 |

## Severity table

| ID  | Topic                                                                                         | Severity | Status |
| --- | --------------------------------------------------------------------------------------------- | -------- | ------ |
| F1  | `create(all)` Dense/Sparse own static names (`fromNative` extra; `_swapRows` / `_forEachRow`) | major    | fixed  |
| F2  | Subclassed `BigNumber` instance `constructor` is the subclass, not `Decimal`                  | major    | fixed  |
| F3  | BigNumber `[[Prototype]]` is native helpers, then `Function.prototype`                        | minor    | fixed  |
| F4  | Named `DenseMatrix` / `SparseMatrix` still own factory statics mathjs does not                | minor    | fixed  |
| F5  | `create(all)` dense/sparse `prototype` is non-writable (class)                                | minor    | fixed  |
| F6  | Fraction `[[Prototype]]` and `numerator`                                                      | minor    | fixed  |
| F7  | `new` of the Decimal Proxy used the Proxy as `new.target` (`acoth` BigNumber sign)            | major    | fixed  |
| F8  | `Decimal.clone()` shares `prototype` with Decimal, so F7 stole clone `new.target`             | major    | fixed  |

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

**Severity:** minor (fixed)

**Evidence.** mathjs: `Object.getPrototypeOf(BigNumber) === Function.prototype`. Compat previously inserted a parent object holding native helpers (`fromNumber`, …).

**Fix.** `exposeDecimalConstructor` sets the published function's `[[Prototype]]` to `Function.prototype`. `fromNumber` and the other native statics stay on the implementation class, which is not on that chain. `Reflect.get(BigNumber, 'fromNumber')` is `undefined`, matching mathjs.

**Repro.** `BigNumber [[Prototype]] is Function.prototype, like mathjs`.

### F4. Named Dense/Sparse extra factory statics

**Severity:** minor (fixed)

**Evidence.** Named `DenseMatrix` owned `fromArray`, `fromFlat`, `zeros`, `ones`, `identity`, `diag`, `fill`, `random`. Named `SparseMatrix` owned `validate`, `fromDense`, `fromCOO`, `zeros`, `identity`, `diag`. mathjs named and `create(all)` share `length`, `name`, `prototype`, `diagonal`, `fromJSON`, `_swapRows`, plus sparse `_forEachRow`. Those helpers were non-enumerable when copied from the class.

**Fix.** `namedMatrixTarget` no longer copies the class's own statics. The named shells define `diagonal`, `fromJSON`, `_swapRows`, and sparse `_forEachRow` as own enumerable writable data properties, in mathjs source order. Factory statics remain on `@danielsimonjr/mathts-matrix`.

**Repro.** `named DenseMatrix and SparseMatrix own static names match mathjs`.

### F5. `create(all)` `prototype` descriptor writable: false

**Severity:** minor (fixed)

**Evidence.** mathjs constructors are functions (`prototype` writable true, enumerable false, configurable false). Compat copied the class descriptor, so `prototype` was non-writable. The shell's `[[Prototype]]` was also the native class, which exposed `zeros` and `fromNative` by inheritance.

**Fix.** `withMatrixOwnership` installs `prototype` with mathjs's descriptor flags and sets `[[Prototype]]` to `Function.prototype`. `_swapRows` and `_forEachRow` are still copied as own enumerable properties.

**Repro.** `create(all) matrix prototype is writable like mathjs`.

### F6. Fraction `[[Prototype]]` and `numerator`

**Severity:** minor (fixed)

**Evidence.** mathjs 15.3.0: `Object.getPrototypeOf(Fraction.prototype) === Object.prototype` and `new Fraction(1, 2).numerator` is `undefined`. fraction.js stores `s`, `n`, and `d`, and multiplies with `mul`.

**Fix.** The published prototype's parent is `Object.prototype`. The core brand is a symbol on that prototype, so it is not a string own name. Call sites that used to read `numerator` or call `multiply` / `subtract` / `divide` read `s`/`n`/`d` or call `mul`/`sub`/`div`. `corr` still throws mathjs's Fraction/BigNumber conversion `TypeError`, and `sqrtm` under `number: 'Fraction'` matches the docs-examples baseline.

**Repro.** Challenge test `Fraction public prototype own names match mathjs (kernel aliases are inherited)`.

### F7. `new` of the published Decimal Proxy used the Proxy as `new.target`

**Severity:** major (fixed)

**Evidence.** mathjs 15.3.0 `acoth(bignumber(2))` is a positive Decimal. After putting native helpers off `Function.prototype`, `exposeDecimalConstructor` returned a Proxy so `precision` writes still reached the implementation class. `new` of that Proxy sets `new.target` to the Proxy. The shell treated only the inner `function Decimal` as the published constructor, so `Reflect.construct(Ctor, args, proxy)` built instances whose `atanh` sign did not match decimal.js. Oracle `extended1855` then failed `acoth` “should return the hyperbolic arccot of a bignumber” (`s: -1` vs `s: 1`). Factory `compare` uses `new BigNumber(cmp)` on the same constructor.

**Fix.** Treat `new.target === published` (the Proxy) the same as `new.target === Decimal`.

**Repro.** Challenge test `acoth of a BigNumber matches mathjs`.

### F8. Clone constructors were treated as published `new`

**Severity:** major (fixed)

**Evidence.** mathjs 15.3.0 `Decimal.clone()` is a different function whose `prototype` is the same object as `Decimal.prototype`. `JSON.stringify(clone(-0))` is `"-0"`; clone `toJSON` is `valueOf`. After F7, `exposeDecimalConstructor` used `Ctor` as `new.target` whenever `new.target.prototype === Ctor.prototype`. Clone construction goes through that shell (`installDecimalClone` uses the published constructor as `base`), so clone instances were built as ordinary Decimals: tagged `toJSON`, constructor bounds from the class, and overflow sign `-Infinity` where mathjs saturates `Infinity`.

**Fix.** The inner `function Decimal`, the settings Proxy, and the implementation class count as published `new` (so bitwise/`floor` results keep `constructor === math.BigNumber`). Any other `new.target` (clone, or a further clone) is kept.

**Repro.** `cloned BigNumber JSON is a string like mathjs`; `bitwise BigNumber results keep the published Decimal constructor`; `bignumber-constructor-clone.test.ts`; `bignumber-large-unit-power.test.ts`.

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

`compat/dist/index.js` after the F1–F8 edits stayed under `ceilingFor` **933888**. The ceiling was not raised.
