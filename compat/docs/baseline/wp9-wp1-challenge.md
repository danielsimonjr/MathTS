# Challenge of PR #2687 (WP9 named-export walk + WP1 classification)

Role: B-Team code challenger on branch `cursor/wp9-wp1-witnesses-1857`.
mathjs unit files: tag `v15.3.0` (`0f5c9095`) at `/tmp/mathjs-15.3.0`.
No runtime code was changed by the PR under review.

**Verdict: NEEDS FIXES**

| Severity | Count |
| -------- | ----: |
| blocker  |     0 |
| major    |     3 |
| minor    |     3 |

## Findings

### F1. `mochaAlreadyGreen` includes operand shapes the mocha files never call

**Severity:** major

**Evidence.** WP1 bucket (b) is supposed to mean the mathjs 15.3.0 _function file already exercises that operand shape_ (plan: “Keys whose function file does not already exercise that operand shape” belong in (a)). The JSON files 174 keys as mocha-green. A file check of tag `v15.3.0` shows at least 29 of those keys are never called:

| Key family                                             | Mocha file                        | What the file actually calls                                                                                                                                             |
| ------------------------------------------------------ | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `apply(*,BigNumber,function)` (2)                      | `mapSlices.test.js`               | `math.apply([[1,2],[3,4]], 0, sum)` — number dim only. `apply` is a synonym of `mapSlices`; BigNumber dim is exactly the hole they correctly put in (a) for `mapSlices`. |
| `compile(Matrix)`                                      | `compile.test.js`                 | `compile(string)` and `compile(Array)` only                                                                                                                              |
| `setCartesian` mixed Array/Matrix (2)                  | `setCartesian.test.js`            | Array,Array and Matrix,Matrix                                                                                                                                            |
| `gcd`/`lcm` BigNumber+Fraction rest (4)                | `gcd.test.js` / `lcm.test.js`     | BigNumber+number and Fraction+number, never BigNumber+Fraction                                                                                                           |
| `median`/`prod` `*,BigNumber` dim (4)                  | `median.test.js` / `prod.test.js` | `median([], 2)` / `prod([], 2)` throw on a _number_ dim                                                                                                                  |
| `map` mixed Array/Matrix rest (2)                      | `map.test.js`                     | Array+Array and Matrix+Matrix                                                                                                                                            |
| `partitionSelect(Matrix,number,{function,string})` (2) | `partitionSelect.test.js`         | comparator / `'asc'`/`'desc'` on Array; Matrix is called without compare                                                                                                 |
| `simplify` Map scopes (4)                              | `simplify.test.js`                | no `Map`                                                                                                                                                                 |
| `resolve(*,null\|undefined)` (6)                       | `resolve.test.js`                 | Object and `new Map`; never `null`/`undefined` as the second argument                                                                                                    |
| `evaluate(Array\|Matrix,Map)` (2)                      | `evaluate.test.js`                | Array/Matrix without Map; string+`createMap()` is Map-typed                                                                                                              |

The three-key `noMochaCoverage` list is therefore **incomplete**. `apply(*,BigNumber,function)` is the same uncovered form as `mapSlices(*,BigNumber,function)`.

**Repro:**

```
cd compat && bunx vitest run tests/parity/unwitnessed-signature-classification-1855.test.ts
# fails: does not file mocha-untested operand shapes as mochaAlreadyGreen
```

### F2. WP9 does not fail if mathjs has an enumerable export that compat omitted

**Severity:** major

**Evidence.** The original walk took `Object.keys(compat)` minus internals, then asserted extras equal `COMPAT_ONLY`, then compared reflection only for names already on both libraries. A mathjs 15.3.0 key that never appears on `Object.keys(compat)` is skipped. That is the opposite of “every `Object.keys(compat)` key minus internal names” plus the missing reverse inclusion.

A negative check is now in `named-export-key-walk-1855.test.ts`: missing mathjs keys must be `[]`, and a mutated `length` / `name` / `kind` on `add` must not equal the live export.

**Repro:**

```
cd compat && bunx vitest run tests/parity/named-export-key-walk-1855.test.ts
```

### F3. `random*` is filed as non-deterministic even though a seeded config is already an oracle

**Severity:** major

**Evidence.** Plan WP1 (c) says a witness, if added, “uses the seeded stream both libraries already share and asserts the same draw.” mathjs `seededrandom.test.js` pins `random()`, `random([5,5])`, `pickRandom(range)`, and `randomInt(1,100)` under `{ randomSeed: 'a' }`. `compat/tests/seeded-instance-parity.test.ts` already matches those draws. The 38 keys are therefore _unwitnessed in the pool_, not _undeterminable_. Dumping them in (c) without a seeded pin overstates the hole.

The new test `matches mathjs 15.3.0 on a seeded random* draw` asserts `random()`, `randomInt(1,100)`, and `pickRandom([1,2,3,4,5])` with `{ randomSeed: 'wp1-challenge' }`.

**Repro:** same vitest file as F1.

### F4. Primitive constant values are outside the WP9 reflection walk

**Severity:** minor

**Evidence.** Kind/constructor/`length`/`name` for `pi` is `constant`/`Number` even if the value were `3`. The walk would not catch a numeric drift. A value check for number/string/boolean shared exports is now in the walk file.

### F5. The three new witnesses _do_ compare mathjs 15.3.0 output

**Severity:** minor (no defect)

**Evidence.** `call()` records `describeValue` or `{ name, message }` from mathjs, named compat, and `compat.default`, then `toEqual`s the compat outcomes to the mathjs outcome (minus the typed-function `signature` field). They are not “did not throw” checks. Extra explicit value/error assertions were added so a later edit cannot weaken that to `ok` only.

### F6. No runtime code, `any`, `@ts-ignore`, skip, or tolerance change in the PR under review

**Severity:** minor (no defect)

**Evidence.** `git show b706da0d --stat` is four files: two tests, one JSON, one changelog fragment. Grep of those files: no `any`, no `ts-ignore`, no `it.skip`, no tolerance.

## What the fixer should do

1. Move every key in F1 from `mochaAlreadyGreen` into `noMochaCoverage` (or a fourth explicit “mocha throws a different shape” bucket if they can show typed-function maps the mocha call onto that key). Counts must still sum to 215.
2. Keep the reverse inclusion and mutation tests in the WP9 file.
3. Either add seeded pool witnesses for the `random*` keys the mocha seed file already calls, or rename (c) so it does not claim those draws are non-deterministic.
4. Do not lower tolerances, skip tests, or add `any` / casts / `@ts-ignore`.

## Review resolution

File check of tag `v15.3.0` (`0f5c9095`) at `/tmp/mathjs-15.3.0`. Buckets now sum to 215: `noMochaCoverage` 66, `mochaAlreadyGreen` 111, `seededDeterministic` 38. Oracle witnesses against mathjs 15.3.0 output: the 66 uncovered keys, plus all 38 seeded `random*` keys. Pool pins stay 1,833, so keys with a value witness are 1,937 / 2,048. The 111 mocha-green keys stay without a new pool row, as WP1 allows.

| Finding | Verdict  | What changed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Evidence                                                                                                                                                                                                                                                                                                                                                |
| ------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1      | ACCEPTED | Moved the 29 listed keys (already moved on this branch) and 34 more the unit files never call: mixed `setDifference` / `setIntersect` / `setSymDifference` / `setUnion`, all three Matrix `setIsSubset` forms, both Matrix `setSize` forms, `sort(Matrix,function\|string)`, `median`/`prod` `(Matrix,number)`, `rationalize(Node,boolean)`, `evaluate`/`parse` Array or Matrix with an Object scope, and the `solveODE` scalar BigNumber/Unit/number and Matrix+Object forms that the file never builds. Each new key has an oracle witness (value or error text) on the named export and `compat.default`. | `unwitnessed-signature-classification-1855.test.ts` passes, including `does not file mocha-untested operand shapes as mochaAlreadyGreen`. `range(true)`, `lgamma(bignumber)`, `qr(sparse)`, `nthRoot(complex, number)`, `leafCount(Node)`, and `median`/`prod` number dimensions on Array stay in `mochaAlreadyGreen` because those files do call them. |
| F2      | ACCEPTED | Kept the reverse-inclusion and mutation tests. `Object.keys(mathjs)` minus internal names missing from the walked compat surface is `[]`, so no compat export was added.                                                                                                                                                                                                                                                                                                                                                                                                                                     | `named-export-key-walk-1855.test.ts`: 5 passed.                                                                                                                                                                                                                                                                                                         |
| F3      | ACCEPTED | Renamed (c) from `nonDeterministic` to `seededDeterministic`. Every one of the 38 keys is witnessed with `{ randomSeed: 'wp1-challenge' }` on a fresh `create(all)` pair, and `oracleSignature` must be that key.                                                                                                                                                                                                                                                                                                                                                                                            | The seeded test lists the same 38 keys and passes.                                                                                                                                                                                                                                                                                                      |
| F4      | ACCEPTED | Kept the number/string/boolean constant-value check in the walk.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Same walk file, test `matches primitive constant values on shared named exports`.                                                                                                                                                                                                                                                                       |
| F5      | ACCEPTED | No change. Witnesses compare `describeValue` or error name and message to mathjs 15.3.0.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Classification witness test.                                                                                                                                                                                                                                                                                                                            |
| F6      | ACCEPTED | No `any`, `@ts-ignore`, skip, or tolerance change. `call` now takes `object` so a `create(all)` instance type-checks.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | `bunx tsc -p compat/tsconfig.test.json` exits 0.                                                                                                                                                                                                                                                                                                        |
