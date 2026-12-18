# Issue #2484 Declaration Surface & Strict Fixture Audit (2026-12-10)

Measured on `origin/main` `69f2520c9` with `tsc 7.0.2` (`strict: true`, `module: "NodeNext"`, `moduleResolution: "NodeNext"`, `skipLibCheck: false`) against pinned `mathjs@15.3.0`.

## 1. Re-derived Capitalized Type-Declaration Audit (95 names: 94 declarations + `export { Fraction }`)

Command:

```sh
bun run build
node compat/docs/baseline/audit-declarations-2484.mjs
```

`node_modules/mathjs/types/index.d.ts` exports **95** capitalized type/interface/re-export declarations (94 `export interface`/`export type` declarations plus `export { Fraction }`). Note: `index.d.ts` also has two `export const { ... }` blocks exporting 46 capitalized value-only names (39 `*Dependencies` objects, 6 constants `LN2`/`LN10`/`LOG2E`/`LOG10E`/`SQRT1_2`/`SQRT2`, and `Node`), which are outside this type-declaration scan. Both `mathjs/types/index.d.ts` and `compat/dist/index.d.ts` report `0` `.d.ts` errors under `skipLibCheck: false`.

| Category (`mathjs` -> `compat`) |  Count | Notes                                                                                                                                                                                                                                          |
| ------------------------------- | -----: | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `value+type` -> `value+type`    |     16 | `AccessorNode`, `ArrayNode`, `AssignmentNode`, `BlockNode`, `ConditionalNode`, `ConstantNode`, `Fraction`, `FunctionAssignmentNode`, `IndexNode`, `Matrix`, `ObjectNode`, `OperatorNode`, `ParenthesisNode`, `RangeNode`, `SymbolNode`, `Unit` |
| `type-only` -> `type-only`      |     49 | Includes the 23 WP2 (#2688) names                                                                                                                                                                                                              |
| `type-only` -> `value+type`     |      4 | `BigNumber`, `Complex`, `Index`, `Parser` (compat exports both runtime constructors and types)                                                                                                                                                 |
| `value+type` -> `value-only`    |      2 | `FunctionNode`, `RelationalNode` (missing type merge in compat; Slice 3)                                                                                                                                                                       |
| `type-only` -> `value-only`     |      2 | `Help`, `ResultSet` (missing type merge in compat; Slice 3)                                                                                                                                                                                    |
| `type-only` -> `absent`         |     22 | 15 node `*Ctor` aliases + 7 non-`*Ctor` names                                                                                                                                                                                                  |
| **Total**                       | **95** | **69 usable as types**, **4 value-only**, **22 absent**                                                                                                                                                                                        |

### Absent names (22)

- **15 node `*Ctor` aliases** (unshipped per plan-1855.md WP2 / review F12 unless a real mathjs 15.3.0 consumer import is cited; `mathjs@15.3.0` `test/typescript-tests/testTypes.ts` imports none of them):
  `AccessorNodeCtor`, `ArrayNodeCtor`, `AssignmentNodeCtor`, `BlockNodeCtor`, `ConditionalNodeCtor`, `ConstantNodeCtor`, `FunctionAssignmentNodeCtor`, `FunctionNodeCtor`, `IndexNodeCtor`, `ObjectNodeCtor`, `OperatorNodeCtor`, `ParenthesisNodeCtor`, `RangeNodeCtor`, `RelationalNodeCtor`, `SymbolNodeCtor`.
- **7 non-`*Ctor` names** (tracked for Slice 2 decision: native-backed alias or justified-internal allowlist):
  `FactoryDependencies`, `MathJsFactory`, `ObjectWrappingMap`, `ParseFunction`, `PartitionedMap`, `Simplify`, `SimplifyContext`.

### Value-only in compat (4 — missing type merge, Slice 3)

`FunctionNode`, `Help`, `RelationalNode`, `ResultSet`. In TypeScript, `import type { FunctionNode }` resolves to the value declaration and fails with `TS2749` when used in a type position.

### Bidirectional Assignability (0-arg, across the 69 present-as-type names)

This replaces the unverified "93 differing declaration meanings" figure:

| Direction / Bucket                                                            |       Count |
| ----------------------------------------------------------------------------- | ----------: |
| Mutually assignable (`mathjs <-> compat`)                                     |          19 |
| `mathjs -> compat` only                                                       |           4 |
| `compat -> mathjs` only                                                       |           4 |
| Neither direction assignable (structural / nominal differences)               |          38 |
| Generic-arity (`TS2314`: requires type argument(s), not comparable at 0 args) |           4 |
| **Total structural non-mutual (present as type)**                             |      **46** |
| **Total non-mutual including generic-arity (present as type)**                |      **50** |
| **Total non-mutual + value-only + absent**                                    | **76 / 95** |

Per-name breakdown:

- **Mutually assignable (19):** `ConfigOptions`, `CreateUnitOptions`, `Distribution`, `EvalFunction`, `FractionDefinition`, `ImportObject`, `ImportOptions`, `Index`, `MapLike`, `MathJsFunctionName`, `MathScope`, `MatrixStorageFormat`, `OperatorNodeFn`, `OperatorNodeMap`, `OperatorNodeOp`, `PolarCoordinates`, `SimplifyOptions`, `UnitPrefix`, `UnitSystemName`.
- **`mathjs -> compat` only (4):** `BaseUnit`, `FactoryFunctionMap`, `SimplifyRule`, `UnitComponent`.
- **`compat -> mathjs` only (4):** `FormatOptions`, `Fraction`, `MathJSON`, `Parser`.
- **Neither direction assignable (38):** `AccessorNode`, `ArrayNode`, `AssignmentNode`, `BigNumber`, `BlockNode`, `Complex`, `ConditionalNode`, `ConstantNode`, `FunctionAssignmentNode`, `IndexNode`, `LUDecomposition`, `MathArray`, `MathCollection`, `MathExpression`, `MathGeneric`, `MathJsInstance`, `MathJsStatic`, `MathNode`, `MathNodeCommon`, `MathNumericType`, `MathScalarType`, `MathType`, `Matrix`, `MatrixCtor`, `NodeCtor`, `ObjectNode`, `OperatorNode`, `ParenthesisNode`, `ParseOptions`, `QRDecomposition`, `RangeNode`, `SLUDecomposition`, `SchurDecomposition`, `SymbolNode`, `Unit`, `UnitCtor`, `UnitDefinition`, `UnitStatic`.
- **Generic-arity `TS2314` (4):** `FactoryFunction`, `MathJsChain`, `MatrixFromFunctionCallback`, `NoLiteralType`.

## 2. Strict NodeNext `testTypes.ts` Fixture (mathjs 15.3.0)

Upstream fixture: `https://raw.githubusercontent.com/josdejong/mathjs/v15.3.0/test/typescript-tests/testTypes.ts` (3,379 lines), with imports and `declare module` rewritten to `mathjs` vs `@danielsimonjr/mathts-compat`, compiled under `tsc 7.0.2` (`strict: true`, `module: "NodeNext"`, `moduleResolution: "NodeNext"`, `skipLibCheck: false`, `types: ["node"]`).

| Target                                       | Diagnostics | Breakdown                                                                       |
| -------------------------------------------- | ----------: | ------------------------------------------------------------------------------- |
| Pinned `mathjs@15.3.0`                       |       **8** | Baseline upstream strict diagnostics                                            |
| `@danielsimonjr/mathts-compat` (`69f2520c9`) |     **190** | **135** `TS2315: Type 'Chain' is not generic.` + **55** non-`Chain` diagnostics |

### Why 190 vs the earlier 59 on `c7dfca915`

WP2 (#2688) exported `MathJsChain` as an alias of the unparameterized `Chain` type. Previously, `MathJsChain` was absent (1 import error, which typed `MathJsChain` as `any` for the rest of `testTypes.ts`). Exporting it without a type parameter surfaced **135** `TS2315: Type 'Chain' is not generic.` diagnostics on `MathJsChain<T>` annotations in `testTypes.ts`. Excluding those 135 `TS2315` diagnostics, the non-`Chain` count is **55** (down from 59 on `c7dfca915`).

## 3. Packed-Consumer Guard

`compat/tests/public-type-scan-consumer.mts` is wired into `tools/test/consumer-typecheck.mjs` (both default and `NodeNext` resolutions) and imports all **69** currently-usable-as-type capitalized mathjs 15.3.0 type names via `import type` so any accidental removal fails the packed consumer check.

## Slice 3 update: value/type merges for the four value-only names (2026-12-10)

Measured on `origin/main` `29590a568` (before) and the Slice 3 branch (after), same commands as above.

- `FunctionNode`, `RelationalNode`, `Help` and `ResultSet` now export a type merged into the runtime value (`compat/src/named-instance-exports.ts`, `compat/src/named-symbols.ts`). Types are defined over the native classes: `CompatFunctionNode` and `CompatRelationalNode` (`compat/src/expression-types.ts`), the instance types of the native `Help` and `ResultSet` classes.
- `new FunctionNode(fn, args)` returns `CompatFunctionNode<fn, args>` (a string callee becomes `SymbolNode`, as in both runtimes); `new RelationalNode(conditionals, params)` returns `CompatRelationalNode<params>`. `isFunctionNode`, `isRelationalNode` and `isHelp` narrow to those types.
- Audit script after the change: `valueOnlyInCompat` 4 -> **0**; `presentAsTypeCount` 80 (all 95 minus the 15 `*Ctor` aliases). Zero-arg assignability: 21 mutual, 4 `mathjs -> compat` only, 4 `compat -> mathjs` only, 45 neither (the four merged names join this bucket), 6 generic-arity.
- Strict NodeNext fixture: **190 -> 187** diagnostics (pinned mathjs itself: 8). Removed: the two `TS2749` "refers to a value" errors (`toMatchTypeOf<Help>`, `toMatchTypeOf<FunctionNode>` after the guards) and the `TS2344` at `node4.args[1].args[0]` (`SymbolNode`), now inferred through the typed `FunctionNode` constructor. The `toMatchTypeOf<math.RelationalNode>` line still fails (TS2344 -> TS2740), like the other node classes: compat's `MathNode` lacks `comment` and carries the native private members.

Declarations of mathjs that contradict both runtimes (probed with `node -e` against pinned mathjs 15.3.0 and the compat build; not copied into compat's types):

| Declaration (mathjs `types/index.d.ts`) | mathjs runtime                                                        | compat runtime |
| --------------------------------------- | --------------------------------------------------------------------- | -------------- |
| `Help.toJSON(): string`                 | returns an object (`typeof` `object`)                                 | same           |
| `ResultSet.toJSON(): MathJSON`          | returns `{ mathjs: 'ResultSet', entries: [...] }` (no `value`/`unit`) | same           |

## 4. Slice 4: generic `MathJsChain<TValue>` (2026-12-10)

Measured on the Slice 4 branch (base `origin/main` `88e33b68b`), same fixture and `tsc` as section 2, after `bunx turbo build --filter=@danielsimonjr/mathts-compat`.

- `MathJsChain<TValue = unknown>` is now `{ done(): TValue } & Chain` (`compat/src/chain-types.ts`). `MathJsChain<number>` is not assignable to `MathJsChain<string>`; bare `MathJsChain` is the open `Chain`.
- Strict NodeNext fixture: **187 -> 178** diagnostics (pinned mathjs itself: 8). The 135 `TS2315 Type 'Chain' is not generic` are gone; 125 `TS2554` `toMatchTypeOf<MathJsChain<T>>` failures remain.
- Classification of the 125: chain methods resolve through the open method index `(...args: unknown[]) => Chain`, so their `done()` is `unknown`. Propagating the result type needs a per-method chain declaration selected by the held type. Deriving it from `MathJsInstance` with `ReturnType` takes the last overload and gives wrong types (`sqrt` -> `(number | Complex)[][] | SparseMatrix`, `boolean` -> `boolean[]` for a scalar), so it was not shipped. Fixable declaration work, left for a later slice.
- A variant that also typed `valueOf()` and `value` as `TValue` measured 186: the existing typed chain factories hold `value: unknown`, so `chain(12)` was not assignable.
- Review pass (2026-12-11): `MathJsChain<TValue>` adds typed methods selected by the held type (`ValueChainMethods`): `format` gives `MathJsChain<string>` for any held type; on a number chain, `abs add cbrt ceil clone cube divide exp expm1 fix floor mod multiply round sqrt square subtract unaryMinus` with number arguments give `MathJsChain<number>` (other arguments keep the open `Chain` overload). The typed `chain(3)` factory result carries the same methods. Strict fixture: **178 -> 172** (pinned mathjs: 8). The remaining TS2554 chain assertions cover other methods/held types (`bignumber`, `bigint`, `fraction`, `unit`, `count`, `gcd`, `log`, collection chains, ...); same fixable declaration family, left for a later slice.

## 5. Slice 5: `*Ctor` aliases and reconciliation of the remaining strict diagnostics (2026-12-11)

Measured on `origin/main` `81bd4c07d` after `bun run build`, same fixture and `tsc` as section 2: **172** diagnostics (pinned mathjs itself: 8, unchanged).

### The 15 node `*Ctor` aliases stay unshipped

Plan-1855 WP2 / review F12 ship an alias only with a cited mathjs 15.3.0 consumer import. Evidence that none exists:

- `test/typescript-tests/testTypes.ts` at `v15.3.0` imports none of the 15 names (section 2 fixture).
- GitHub code search, 2026-12-11, one query per name (`gh search code "<Name> mathjs" --limit 50`, results with paths ending `.d.ts`, `.scala`, `.json`, `.fs`, `.md` and this repository dropped): **0** hits for each of the 15 names. A broader `gh search code ConstantNodeCtor` / `SymbolNodeCtor` returned only copies of `types/index.d.ts`, ScalablyTyped Scala facades, a JS file and `pawtograder/platform` `lib/gradebookExpressionTester.ts`, whose `SymbolNodeCtor` / `FunctionNodeCtor` are local `const` names (it imports only `AssignmentNode, FunctionNode, MathNode` from `mathjs`).

The exception list (these 15 names) is committed in the header of `compat/tests/public-type-scan-consumer.mts`; the runtime classes (`math.SymbolNode`, ...) are exported and typed.

### Classification of the 172 diagnostics

| Family                                                                                                                                                                                                                  | Count | Class                                                                                                                                                                                                                            | Evidence       |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----: | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| `TS2554` `toMatchTypeOf<MathJsChain<T>>()` on chain methods/held types without a typed `ValueChainMethods` entry                                                                                                        |   119 | fixable declaration (continue section 4)                                                                                                                                                                                         | section 4      |
| `TS2578` unused `@ts-expect-error` (lines 92, 94, 96, 105, 107, 109: `add`/`multiply` with a string operand)                                                                                                            |     6 | fixable declaration: compat's `add`/`multiply` signatures admit `string`, mathjs's reject it. Runtime: `add(2,'3')` = 5 and `multiply(2,'2')` = 4 in both; `'3 + 5'` and `'3 cm'` throw `Cannot convert ... to a number` in both | probe below    |
| `TS2362`/`TS2363` `math.pi` in arithmetic (lines 81, 1138)                                                                                                                                                              |     2 | compat types `pi` as `number \| BigNumber`; both runtimes return a BigNumber under `{ number: 'BigNumber' }`                                                                                                                     | probe below    |
| `TS2344`/`TS2532`/`TS2339` reductions with an axis on rank-one input (`sum`/`max`/`variance`, lines 3073-3190)                                                                                                          |    22 | 6 also error on pinned mathjs (lines 3096, 3097, 3124, 3126, 3146, 3154); the rest: rank-one axis-0 returns a scalar in both runtimes                                                                                            | probe below    |
| `TS2345` `traverse((node, path: string, parent: MathNode) => ...)` (line 2019)                                                                                                                                          |     1 | contradicts both runtimes: root call gets `path === null`, `parent === null`                                                                                                                                                     | probe below    |
| `TS2322` `f.subset(index(1))` as `Matrix` (line 1444)                                                                                                                                                                   |     1 | contradicts both runtimes: scalar index returns a number                                                                                                                                                                         | probe below    |
| `TS2322` `ValueType \| undefined` (line 1240)                                                                                                                                                                           |     1 | upstream also errors                                                                                                                                                                                                             | `upstream.out` |
| `TS18046` evaluated function in scope is `unknown` (lines 1199, 1200, 1321)                                                                                                                                             |     3 | fixable declaration (typed `evaluate` scope)                                                                                                                                                                                     | —              |
| `TS2322` `matrix()`/`diag()`/`range()` not assignable to `Matrix` (lines 1404, 1471, 1473)                                                                                                                              |     3 | fixable declaration (return types)                                                                                                                                                                                               | —              |
| `TS2740`/`TS2344` class shape: `Unit[]` from `unit(matrix)`, `Unit.PREFIXES`, `BigNumber`, `Fraction`, `Unit`, `Matrix`, `ConstantNode`, `OperatorNode`, `RelationalNode`, `Chain`, `resolve(matrix)` (lines 1849-2953) |    14 | fixable declaration per class (native classes lack or rename mathjs members; section 1 "neither" bucket)                                                                                                                         | —              |

Total: 119 + 6 + 2 + 22 + 1 + 1 + 1 + 3 + 3 + 14 = 172.

Runtime probe (both runtimes agree on every line). Save as `compat/probe-2484.mjs` (so both packages resolve), run `node compat/probe-2484.mjs` after `bun run build`, then delete it:

```js
import * as mj from 'mathjs';
import { create as cc, all as ca } from '@danielsimonjr/mathts-compat';
for (const [name, m] of [
  ['mathjs', mj.create(mj.all)],
  ['compat', cc(ca)],
]) {
  const t = (f) => {
    try {
      return String(f());
    } catch (e) {
      return 'throws: ' + e.message;
    }
  };
  const b =
    name === 'mathjs'
      ? mj.create(mj.all, { number: 'BigNumber' })
      : cc(ca, { number: 'BigNumber' });
  const roots = [];
  m.parse('1+x').traverse((n, p, parent) => {
    if (!roots.length) roots.push([p, parent]);
  });
  console.log(
    name,
    JSON.stringify({
      add23: t(() => m.add(2, '3')),
      add35: t(() => m.add(2, '3 + 5')),
      add3cm: t(() => m.add(2, '3 cm')),
      mul22: t(() => m.multiply(2, '2')),
      mul35: t(() => m.multiply(2, '3 + 5')),
      mul3cm: t(() => m.multiply(2, '3 cm')),
      piBig: m.typeOf(b.pi),
      sumAxis0: m.typeOf(m.sum(m.matrix([1, 2, 3]), 0)),
      rootPathParent: roots[0],
      subsetScalar: m.typeOf(m.matrix([1, 2]).subset(m.index(1))),
    })
  );
}
```

Output (identical for `mathjs` and `compat`): `add23` 5, `add35`/`add3cm` throw `Cannot convert ... to a number`, `mul22` 4, `mul35`/`mul3cm` throw, `piBig` BigNumber, `sumAxis0` number, `rootPathParent` `[null,null]`, `subsetScalar` number.

## 6. Slice 6: chain methods from the instance overloads (2026-12-11)

Measured on `origin/main` `ef5ce1fea` after `bun run build` (**172**) and on the slice branch after `bunx turbo build --filter=@danielsimonjr/mathts-compat` (**133**), same fixture and `tsc` 7.0.2 as section 2. Pinned mathjs itself: 8 (unchanged).

- `MathJsChain<T>` and the typed `chain()` results (number, BigNumber, Fraction, bigint, collection, string, node and any other held value) now carry one method per `MathJsInstance` key (`ValueChainMembers` in `compat/src/chain-types.ts`). A method reads the held type from the receiver's `done()` (`this: { done(): Held }`), lists the instance function's call signatures in declaration order (one pattern with 40 signatures; a function with more than 40 loses its first ones), and returns `MathJsChain<R>` for the first signature whose parameters accept `[Held, ...args]`. A signature that accepts any argument list (`(...args: unknown[])`) is skipped; when nothing matches, the method returns the open `Chain` (no change from before).
- The previous slice's explicit declarations stay ahead of the derived overloads: `format` gives `MathJsChain<string>`, and the number methods keep a number chain numeric (mathjs declares `sqrt(number): number`; compat's `sqrt` says `number | Complex`).
- `chain(3).ones(2, 'dense')` and `zeros(2, 'sparse')` stay rejected (fixture lines 1407/1409 keep their `@ts-expect-error` used); `cbrt`/`cube`/`exp`/`expm1` stay rejected on a collection chain.
- Counts by code, before -> after: `TS2554` 119 -> 80; all other codes unchanged (`TS2344` 30, `TS2578` 6, `TS2322` 5, `TS2740` 4, `TS18046` 3, `TS2339`/`TS2345`/`TS2362`/`TS2363`/`TS2532` 1 each).
- The 80 remaining `TS2554` are declaration gaps of the instance functions themselves, not of the chain: the matching overload returns `unknown` or a wider type than mathjs declares (for example `bignumber`/`complex`/`boolean`/`string`/`bigint` of an array, `matrix`/`sparse`/`index` of an array, `lsolve`/`lusolve`/`usolve`, `ceil`/`fix`/`floor`/`round` of a number (`MathNumericType` expected), `gcd`/`hypot`/`count`/`isFinite` of an array, unit `divide`/`cube`, `clone` of a BigNumber (compat `clone` is typed for nodes only)).
- Pinned by `compat/tests/chain-members-2484-s6-type-consumer.mts` (19 upstream assertions in assignment form plus `MathJsChain<number>` not assignable to `MathJsChain<string>`), compiled with strict NodeNext by `compat/tests/chain-generic-2484-s4-challenge.test.ts`.
- Review pass (2026-12-11): instance declarations narrowed where both runtimes agree (challenge F2-F5): `abs` of a Fraction/BigNumber keeps the type, `multiply` of two matrices gives a matrix, `typeOf` gives `string`, `round` of a BigNumber gives a BigNumber, `sqrt` of a BigNumber gives `BigNumber | Complex` (no plain `number`), `matrix(number[] | number[][])` gives `CollectionMatrix<number>` (rows with different literals inferred no element type before and fell to `BridgeMatrix`), and `chain(matrix)` is a typed matrix chain. Strict fixture: **133 -> 126** (`TS2554` 80 -> 73; other codes unchanged). Pinned by `compat/tests/chain-members-2484-s6-challenge-type-consumer.mts`.

## 8. Slice 8: `count`, `isBounded` and `isFinite` declarations (2026-12-11)

Measured on `origin/main` `5f61b43ce` after `bun run build` (**117**) and on the slice branch after `bunx turbo build --filter=@danielsimonjr/mathts-compat` (**112**), same fixture and `tsc` as section 2. Pinned mathjs itself: 8 (unchanged). `TS2554` 64 -> 59; all other codes unchanged.

- `MathJsInstance` declares `count(x: MathCollection | string | boolean): number`, `isBounded(x: MathType | string | null): boolean` and `isFinite` (scalar -> `boolean`; `MathArray` -> `MathArray<boolean>`; matrix -> `CollectionMatrix<boolean>`) in `compat/src/compat-predicate-types.ts`. Before, all three returned `unknown`.
- Runtime probe (identical for `mathjs` and `compat`): `isBounded(7)` true, `isBounded([1, Infinity])` false, `isBounded(matrix([1,2]))` true, `isFinite(8)` true, `isFinite([1, Infinity])` `[true,false]`, `isFinite(matrix([1, Infinity]))` DenseMatrix `[true,false]`, `count([1,2])` 2, `count('mathjs')` 6, `count(matrix([[1,2]]))` 2, `count(true)` 4, `isBounded('3')` true, `isBounded(null)` false, `isFinite(1n)` true.
- Kept as a diagnostic (contradicts both runtimes): fixture line 1000, `chain([1, Infinity]).isFinite()` asserted as `MathJsChain<MathCollection>`. mathjs declares `isFinite(A: MathCollection): MathCollection` (numeric elements); both runtimes return a collection of booleans, so compat declares `MathArray<boolean>`.
- Pinned by `compat/tests/chain-predicates-2484-s8-type-consumer.mts`, compiled with strict NodeNext by `compat/tests/chain-generic-2484-s4-challenge.test.ts`.

## 9. Slice 9: `gcd`, `lcm` and `hypot` declarations (2026-12-11)

Measured on `origin/main` `eef2ec9be` after `bun run build` (**112**) and on the slice branch after `bunx turbo build --filter=@danielsimonjr/mathts-compat` (**103**), same fixture and `tsc` as section 2. Pinned mathjs itself: 8 (unchanged). `TS2554` 59 -> 50; all other codes unchanged; no new diagnostic (sorted diff of the two `compat.out` files has no added line).

- `compat/src/compat-arithmetic-types.ts`: `CompatGcd` gains `gcd(number[]): number`, `gcd(BigNumber[]): BigNumber`, variadic number and Fraction overloads and `gcd(MathArray<number>, number, ...number[]): MathArray<number>`; new `CompatLcm` (variadic number/BigNumber/Fraction; array and matrix operands keep the storage) and `CompatHypot` (variadic scalars or one list; the native `hypot` signatures follow). Before, `lcm` was a bare `TypedFunction` (`unknown`) and `hypot` of a list returned `number | BigNumber`.
- Runtime probe (identical for `mathjs` and `compat`): `gcd([1,2])` 1, `gcd([4,6],3)` `[1,3]`, `gcd([4,6],3,4)` `[1,1]`, `gcd(4,6,8)` 2, `gcd([bn,bn])` BigNumber, `gcd(matrix([4,6]))` 2, `gcd(frac,frac)` Fraction, `hypot([3,4])` 5, `hypot(matrix([3,4]))` 5, `hypot([bn,bn])` BigNumber, `hypot(3, bn)` BigNumber, `lcm(4,6)` 12, `lcm(4,6,8)` 24, `lcm([1,2],[3,4])` `[3,4]`, `lcm(4,[6])` `[12]`, `lcm(matrix,matrix)` DenseMatrix, `lcm(bn,bn)` BigNumber, `lcm(frac,frac)` Fraction.
- Kept as diagnostics (contradict both runtimes): fixture lines 872/873, `chain([1, 2]).gcd(3)` and `.gcd(3, 4)` asserted as `MathJsChain<number>`; both runtimes return an array (`[1, 1]`, `[1, 1]`), and compat declares `MathArray<number>`.
- Pinned by `compat/tests/chain-number-theory-2484-s9-type-consumer.mts`, compiled with strict NodeNext by `compat/tests/chain-generic-2484-s4-challenge.test.ts`.

## 10. Slice 10: `bignumber`, `bigint` and `complex` of arrays (2026-12-11)

Measured on `origin/main` `d81a19675` after `bun run build` (**103**) and on the slice branch after `bunx turbo build --filter=@danielsimonjr/mathts-compat...` (**100**), same fixture and `tsc` as section 2. Pinned mathjs itself: 8 (unchanged). `TS2554` 50 -> 47; all other codes unchanged; no new diagnostic (diff of the two `compat.out` files has no added line).

- `compat/src/shims.ts`: `bignumber(readonly unknown[])` returns `MathArray<BigNumber>` and `complex(readonly unknown[])` returns `MathArray<Complex>` (before: `unknown`, and `complex` had no array overload). `functions/src/factories/index.ts`: `bigint(readonly unknown[])` returns a nested bigint array (before: `unknown[]`). A generic leaf-mapping overload (`<T extends readonly unknown[]>(value: T)`) was measured first and raised the count to 106, because a conditional-type read of a generic overload instantiates `T` and matched scalar chain calls; it was dropped.
- Runtime probe (identical for `mathjs` and `compat`): `bignumber([1,[2,3]])` nested BigNumbers, `complex([1,[2,3]])` nested Complex values, `bigint([1,[2,3]])` `[1n,[2n,3n]]`, `chain([12,13]).bignumber().done()` and `.complex().done()` arrays.
- Kept as diagnostics (contradict both runtimes): fixture lines 317 and 400, `chain([12, 13, 14]).boolean()` and `chain([1, 2, 3]).string()` asserted as `MathJsChain<MathCollection>` (numeric elements); both runtimes return `[true, true, true]` and `['1', '2', '3']`, and compat declares `boolean[]` and `string[]`.
- Pinned by `compat/tests/chain-conversions-2484-s10-type-consumer.mts`, compiled with strict NodeNext by `compat/tests/chain-generic-2484-s4-challenge.test.ts`.

## 11. Slice 11: `cube` and `cbrt` of BigNumber, Fraction and Unit (2026-12-11)

Measured on `origin/main` `58ffb7e93` after `bun run build` (**100**) and on the slice branch after `bunx turbo build --filter=@danielsimonjr/mathts-compat` (**96**), same fixture and `tsc` as section 2. Pinned mathjs itself: 8 (unchanged). Removed: fixture lines 658, 729, 732, 755 (`TS2554` 47 -> 43); no new diagnostic.

- `compat/src/compat-arithmetic-types.ts`: `CompatCube` (`BigNumber`, `Fraction`, `Unit` keep their type) and `CompatCbrt` (`BigNumber`, `Unit`), used by `MathJsInstance` (`instance-core.ts`) and the named exports (`named-dispatch-exports.ts`). Before, `cube`/`cbrt` declared core's `BigNumber` (not compat's `BigNumber`) and `unknown` for Fraction and Unit.
- Runtime probe (identical for `mathjs` and `compat`): `cube(bignumber(8))` Decimal 512, `cbrt(bignumber(8))` Decimal 2, `cube(fraction(1,2))` Fraction 0.125, `cube(unit('2 m'))` Unit `8 m^3`, `cbrt(unit('8 m^3'))` `2 m`.
- Kept (contradict both runtimes): fixture lines 957-964, `log`/`log10` of number or BigNumber asserted as `number`/`BigNumber`; both runtimes return a Complex for a negative argument (`log10(bignumber(-1))` is `1.364...i`), and compat declares `number | Complex` / `BigNumber | Complex`.
- Pinned by `compat/tests/chain-cube-cbrt-2484-s11-type-consumer.mts`, compiled with strict NodeNext by `compat/tests/chain-generic-2484-s4-challenge.test.ts`.

## 12. Slice 12: `lsolve`, `usolve` and `lusolve` containers (2026-12-11)

Measured on `origin/main` `426f045ee` after `bun run build` (**96**) and on the slice branch after `bunx turbo build --filter=@danielsimonjr/mathts-compat` (**88**), same fixture and `tsc` as section 2. Pinned mathjs itself: 8 (unchanged). Removed: the eight `TS2554` chain assertions of the `lsolve`, `lusolve` and `usolve` blocks (fixture lines 452, 462, 494, 505, 514, 523, 601, 611); `TS2554` 43 -> 35; no new diagnostic.

- `compat/src/mathjs-linalg/named.ts`: `CompatTriangularSolve` (`lsolve`, `usolve`) and `CompatLusolve`, used by `MathJsInstance` (`instance-core.ts`). Before, the three instance members returned `unknown`. The named exports keep their declared type.
- Runtime probe (identical for `mathjs` and `compat`): `lsolve(A, [1,2])` Array, `lsolve(A, matrix)` Array, `lsolve(matrix(A), [1,2])` DenseMatrix, `usolve(U, matrix)` Array, `usolve(matrix(U), [1,2])` DenseMatrix, `lusolve(A, b)` Array for array or matrix `b`, `lusolve(matrix(A), [1,2])` DenseMatrix, `lusolve(lup(A), [1,2])` DenseMatrix; `lusolve(2, [4])` throws in both, so no number overload.
- Kept as diagnostics (contradict both runtimes, section 10): fixture lines 317 and 400 (`boolean`/`string` of an array asserted as numeric `MathCollection`).
- Pinned by `compat/tests/chain-linear-solve-2484-s12-type-consumer.mts` (strict NodeNext through `chain-generic-2484-s4-challenge.test.ts`) and `compat/tests/linear-solve-2484-s12.test.ts` (runtime containers of both runtimes, and three rejected containers; an `unknown` input keeps `unknown` because the named `identity` is typed `unknown`).

## 14. Slice 14: instance `createUnit` returns `Unit` (2026-12-11)

Measured on `origin/main` `91b62cb37` after `bun run build` (**87**) and on the slice branch after `bunx turbo build --filter=@danielsimonjr/mathts-compat` (**85**), same fixture and `tsc` as section 2. Pinned mathjs itself: 8 (unchanged). Removed: fixture lines 336 and 345 (`chain(math.createUnit(...))` asserted as `MathJsChain<Unit>`); `TS2554` 34 -> 32; no new diagnostic.

- `compat/src/config-types.ts`: `CompatCreateUnit` (a name with an optional string, definition object or `Unit`, or a record of those, plus `CreateUnitOptions`), used by `MathJsInstance` (`instance-core.ts`). Before, the instance member returned `unknown`, so `chain(createUnit(...))` was the open `Chain`. The named export keeps its declared type.
- Runtime probe (identical for `mathjs` and `compat`): `createUnit(name)`, `createUnit(name, '2 m', { override: false })`, `createUnit(name, { definition, aliases })`, `createUnit({ a: '4 m', b: { definition: '5 m' } })` and `createUnit(name, unit('6 m'))` each return a `Unit`.
- Runtime difference found, not in scope (declarations only): compat has a built-in `furlong` unit and mathjs 15.3.0 does not, so `createUnit('furlong')` (fixture line 336) throws `a unit with that name already exists` in compat and succeeds in mathjs. Owner: the unit-table work package.
- Pinned by `compat/tests/create-unit-2484-s14.test.ts` (runtime of both, the strict NodeNext consumer fixture `create-unit-2484-s14-type-consumer.mts`, and three rejected lines in `create-unit-2484-s14-invalid.mts`).

## 15. Slice 15: `divide`, `dotDivide`, `dotMultiply`, `dotPow` results (2026-12-11)

Measured on `origin/main` `11d3c2db1` after `bun run build` (**85**) and on the slice branch after `bunx turbo build --filter=@danielsimonjr/mathts-compat` (**76**), same fixture and `tsc` as section 2. Pinned mathjs itself: 8 (unchanged). Removed: fixture lines 762, 763, 767 (`divide`), 772, 784 (`dotDivide`), 787, 799 (`dotMultiply`), 802, 814 (`dotPow`); `TS2554` 32 -> 23; no new diagnostic (the remaining line list is a subset of the slice 14 list).

- `compat/src/compat-arithmetic-types.ts`: `CompatDivide` (Unit/Unit gives `Unit | number`, Unit/number and number/Unit give `Unit`, number/number `number`, BigNumber and Fraction keep their type, an array or matrix divided by a number keeps its storage), `CompatDotDivide`, `CompatDotMultiply` (number, BigNumber, Fraction, number with Unit, element-wise arrays and matrices) and `CompatDotPow` (number pair gives `number | Complex`; collections map element-wise). Each is intersected with the previous native typed-function type, so every call that compiled before still compiles. Used by `MathJsInstance` (`instance-core.ts`) and the named exports (`named-dispatch-exports.ts`). Before, the members returned `unknown`, so the chain was the open `Chain`.
- Runtime probe (identical for `mathjs` and `compat`, `/tmp` scratch, `typeOf` and `format` of each result): `divide(3 m, 1 m)` number 3; `divide(2 m, 6)` Unit; `divide(6, 2 s)` Unit `3 Hz`; `divide([1,2,3], 6)` Array; `divide(matrix, 2)` DenseMatrix; `dotDivide`/`dotMultiply` of number, BigNumber, Fraction, Unit with number (both orders), array with number, array with array, matrix with number/matrix/array give number, BigNumber, Fraction, Unit, Array, Array, DenseMatrix; `dotPow(-8, 1/3)` Complex `1 + 1.732050807568877i`; `dotPow(2, 2 m)` throws in both.
- Runtime difference seen again (section 14, not in scope): `unit('furlong')` exists only in compat.
- Pinned by `compat/tests/divide-elementwise-2484-s15.test.ts` (result kinds of both runtimes, the strict NodeNext consumer fixture `divide-elementwise-2484-s15-type-consumer.mts`, and six rejected lines in `divide-elementwise-2484-s15-invalid.mts`).

## 16. Slice 16: `nthRoots` returns `Complex[]` (2026-12-12)

Measured on `origin/main` `1dce02613` after `bun run build` (**76**) and on the slice branch after `bunx turbo build --filter=@danielsimonjr/mathts-compat` (**75**), same fixture and `tsc` as section 2. Pinned mathjs itself: 8 (unchanged). Removed: fixture line 985 (`chain(1).nthRoots(5)` asserted as `MathJsChain<Array<Complex>>`); `TS2554` 23 -> 22; no new diagnostic.

- `compat/src/complex-results.ts`: `CompatNthRoots` (`number | string | BigNumber | Fraction | Complex`, optional `number` root, gives core `Complex[]`), intersected with the previous typed-function type, used by `MathJsInstance` (`instance-core.ts`) and the named export. Before, the member returned `unknown`.
- Runtime probe (identical for `mathjs` and `compat`): `nthRoots(8, 3)`, `nthRoots(bignumber(8), 3)`, `nthRoots(fraction(1, 4), 2)`, `nthRoots('16', 4)` and `nthRoots(complex(1, 1))` each return an array of Complex values; `nthRoots([1], 2)` throws in both.
- Pinned by `compat/tests/nth-roots-2484-s16.test.ts` (result kinds of both runtimes, the strict NodeNext consumer fixture `nth-roots-2484-s16-type-consumer.mts`, and three rejected lines in `nth-roots-2484-s16-invalid.mts`).

## 17. Slice 17: `numeric` and `index` chain results (2026-12-12)

Measured on `origin/main` `8eba78237` after `bun run build` (**75**) and on the slice branch after `bunx turbo build --filter=@danielsimonjr/mathts-compat` (**72**), same fixture and `tsc` as section 2. Pinned mathjs itself: 8 (unchanged). Removed: fixture lines 365 (`chain(array).index()`), 381 and 384 (`chain(...).numeric('bigint' | 'BigNumber')`); `TS2554` 22 -> 19; no new diagnostic (the remaining line list is a subset of the slice 16 list).

- `compat/src/chain-types.ts`: `DeclaredChainMethod` states `numeric(outputType)` (held `string | number | BigNumber | Fraction`; `number`, `bigint`, `BigNumber`, `Fraction` per output type) and `index(...ranges)` (the instance's index token, assignable to `Index`) ahead of the derived overloads. Before, the derived `numeric` method widened the literal output type to `string` and matched the catch-all overload (a four-type union), and `index` has only a catch-all `(...ranges: unknown[])` signature, which the derivation skips, so the chain was open.
- Runtime probe (identical for `mathjs` and `compat`): `numeric('12','bigint')` bigint, `numeric(12,'BigNumber')` BigNumber, `numeric('1.5','Fraction')` Fraction, `numeric('12')` number, `numeric(true,'number')` and `numeric(3n,'number')` throw `Cannot convert ...`, `index([12,13])` Index, `chain([12,13]).index().done()` Index, `chain('12').numeric('bigint').done()` bigint.
- Measured and not shipped: typing `sparse(number[] | number[][])` as `CollectionMatrix<number>` also removes fixture line 389 (`chain(array).sparse()` as `MathJsChain<Matrix>`, 75 -> 71), but then `isFinite(sparse([[1, 0]]))` selects the `CollectionMatrix<E>` overload and gives `CollectionMatrix<boolean>`, which breaks the slice 8 challenge fixture line 12 (`chain-predicates-2484-s8-challenge-type-consumer.mts`, mathjs declares `MathCollection`). Line 389 stays until the `isFinite` and `sparse` declarations are reconciled together.
- Pinned by `compat/tests/conversion-chain-2484-s17.test.ts` (result kinds of both runtimes, the strict NodeNext consumer fixture `conversion-chain-2484-s17-type-consumer.mts`, and three rejected lines in `conversion-chain-2484-s17-invalid.mts`).

## 18. Slice 18: `fraction`, `rationalize` and `splitUnit` results (2026-12-12)

Measured on `origin/main` `728af4222` after `bun run build` (**72**) and on the slice branch after `bunx turbo build --filter=@danielsimonjr/mathts-compat` (**68**), same fixture and `tsc` as section 2. Pinned mathjs itself: 8 (unchanged). Removed: fixture lines 352 and 354 (`chain('123').fraction(2)`), 394 (`chain(unit).splitUnit([])`) and 546 (`chain('1.23').rationalize()`); `TS2554` 19 -> 15; no new diagnostic.

- `compat/src/mathjs-compat-fraction.ts`: the `(numerator, denominator: number)` overload accepts a string numerator. `compat/src/expression-types.ts`: `CompatRationalize` and `CompatSplitUnit`, intersected with the native typed-function types in `MathJsInstance` (`instance-core.ts`). Before, both members returned `unknown`. The scope parameter is `Record<string, unknown>`, not mathjs's `object`: a fresh object literal argument such as `{ x: 1 }` did not select an `object | boolean` overload and fell through to the typed-function signature (`unknown`).
- Runtime probe (identical for `mathjs` and `compat`): `chain('123').fraction(2)` Fraction 61.5, `fraction('3', 2)` Fraction, `fraction('1.5', 2)` throws `Parameters must be integer`; `rationalize('1.23')` ConstantNode, `rationalize('x/2+1', false)` OperatorNode, `rationalize('x/2+1', true)` and `rationalize('x/2+1', {}, true)` the detailed record (`numerator`, `denominator`, `coefficients`, `variables`, `expression`); `splitUnit(unit('1.5 ft'), ['ft', 'inch'])` and `splitUnit(unit, [])` arrays. mathjs declares `rationalize(expr, true)` as a node; both runtimes return the detailed record, so compat types the record.
- Pinned by `compat/tests/symbolic-unit-chain-2484-s18.test.ts` (both runtimes, `symbolic-unit-chain-2484-s18-type-consumer.mts`, four rejected lines in `symbolic-unit-chain-2484-s18-invalid.mts`).

## 19. Slice 19: `string` of an array and chain `pickRandom` (2026-12-12)

Measured on `origin/main` `f918232d2` after `bun run build` (**68**) and on the slice branch after `bunx turbo build --filter=@danielsimonjr/mathts-compat` (**67**), same fixture and `tsc` as section 2. Pinned mathjs itself: 8 (unchanged). Removed: fixture line 2968 (`chain([1, 2, 3]).pickRandom(2)` as `MathJsChain<number[]>`); no new diagnostic.

- `functions/src/factories/index.ts`: the `string` overloads list the array forms (`string[][][]`, `string[][]`, `string[]`) ahead of `(x?: unknown): string`. Before, the `unknown` overload came first and caught every array, so `string([1, 2, 3])` and `chain([1, 2, 3]).string()` were typed `string`. `compat/src/chain-types.ts`: `DeclaredChainMethod` states `pickRandom()` (the element) and `pickRandom(count, weights?)` (an element array) for a held array; the derived overload lost the generic element and gave `unknown[]`.
- Runtime probe (identical for `mathjs` and `compat`): `string([1, 2, 3])` `['1','2','3']`, `string([[1, 2]])` `[['1','2']]`, `chain([1, 2, 3]).string().done()` a string array, `chain([1, 2, 3]).pickRandom(2).done()` a two-number array, `chain([1, 2, 3]).pickRandom().done()` a number.
- Kept, contradicts both runtimes: fixture lines 317 and 400 assert `chain(array).boolean()` / `.string()` as `MathJsChain<MathCollection>`. Both runtimes hold a `boolean[]` / `string[]`, and `MathCollection` (in mathjs's declarations too) has numeric leaves, so neither array is assignable. The array sum/extremum lines (3073-3166) assert `number[]` for an axis reduction of a `number[][]`; both runtimes return `undefined` for `sum([], 0)` and `[]` / `[null]` for `sum([[]], 0|1)` and `max([[]], 1)`, which compat's declaration keeps.
- Pinned by `compat/tests/string-pick-random-2484-s19.test.ts` (both runtimes, `string-pick-random-2484-s19-type-consumer.mts`, four rejected lines in `string-pick-random-2484-s19-invalid.mts`).
