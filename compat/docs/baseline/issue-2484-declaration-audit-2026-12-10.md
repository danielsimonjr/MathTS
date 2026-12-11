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
