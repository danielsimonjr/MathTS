# Challenge of #1855 WP2 (PR type names)

Role: B-Team code challenger on PR #2688 / branch `cursor/compat-wp2-type-names-9f6f` (head at challenge start: `1afc529a`).
This document does not edit the WP2 implementation. Repro is `compat/tests/wp2-consumer-type-names.test.ts` plus `bunx tsc -p compat/tsconfig.test.json`.
mathjs 15.3.0 types: [types/index.d.ts](https://raw.githubusercontent.com/josdejong/mathjs/v15.3.0/types/index.d.ts). mathjs's only TypeScript consumer file is `test/typescript-tests/testTypes.ts`.

**Verdict: NEEDS FIXES**

| Severity | Count |
| -------- | ----: |
| blocker  |     0 |
| major    |     8 |
| minor    |     3 |
| note     |     5 |

The 23 names are importable (the existing `public-type-names-2484.test.ts` still holds). Several aliases are the wrong native type for how mathjs 15.3.0 consumers write those names.

## Findings

### F1. `MathJsChain` is `ChainInstance`, so `chain(1).add(2)` is untyped

**Severity:** major

**Evidence.** mathjs `MathJsChain` is a large interface with `add`, `abs`, `done`, … (`types/index.d.ts`; `testTypes.ts` uses `expectTypeOf(math.chain(1).add(2)).toMatchTypeOf<MathJsChain>()`). Compat aliases `ChainInstance` from functions, which is `{ pipe, done, value, [key: string]: unknown }`.

```
compat/tests/wp2-consumer-type-names.test.ts(49,11): error TS2741: Property 'pipe' is missing in type 'FractionPartChain<1, bigint>' but required in type 'ChainInstance<unknown>'.
compat/tests/wp2-consumer-type-names.test.ts(50,33): error TS18046: 'chained.add' is of type 'unknown'.
```

The index signature makes every method `unknown` (too loose for names, too strict to call). Assigning the runtime `chain(1)` result to `MathJsChain` also fails because the named chain type does not include `pipe`.

**Repro.** `const chained: MathJsChain = chain(1); chained.add(2)`.

### F2. `Distribution` is the stats pdf/cdf object, not mathjs's RNG bag

**Severity:** major

**Evidence.** mathjs:

```ts
export interface Distribution {
  random(size: any, min?: any, max?: any): any;
  randomInt(min: any, max?: any): any;
  pickRandom(array: any): any;
}
```

Compat re-exports `functions/src/typed/dist-objects.ts` `Distribution` (`pdf`, `cdf`, `quantile`, `mean`, `variance`, `sample`).

```
compat/tests/wp2-consumer-type-names.test.ts(106,7): error TS2353: 'random' does not exist in type 'Distribution'.
```

**Repro.** `const dist: Distribution = { random() { return 0 }, randomInt() { return 0 }, pickRandom(a) { return a } }`.

### F3. `FactoryFunction` is the MathTS registry record, not mathjs `(scope) => T`

**Severity:** major

**Evidence.** mathjs: `export type FactoryFunction<T> = (scope: MathScope) => T`. Compat: `@danielsimonjr/mathts-core` `FactoryFunction` is `{ name, dependencies, factory }`. `FactoryFunctionMap` is nested maps of that record, so a callable factory is not a map value either.

```
compat/tests/wp2-consumer-type-names.test.ts(126,11): error TS2322: Type '(_scope: Record<string, unknown>) => ...' is not assignable to type 'FactoryFunction<(x: number) => number>'.
compat/tests/wp2-consumer-type-names.test.ts(129,39): error TS2322: Type 'FactoryFunction<...>' is not assignable to type 'FactoryFunction<TypedFunction> | FactoryFunctionMap'.
```

core even documents two different `FactoryFunction` types (`core/src/index.ts` vs `core/src/factory.js`). WP2 picked the registry one.

**Repro.** `const f: FactoryFunction<number> = (_scope) => 1`.

### F4. `FractionDefinition` is `IFraction`, not `{ a, b }`

**Severity:** major

**Evidence.** mathjs: `{ a: number; b: number }`. Compat: `IFraction` (`numerator`/`denominator` bigint plus methods).

```
compat/tests/wp2-consumer-type-names.test.ts(100,39): error TS2353: 'a' does not exist in type 'IFraction'.
```

**Repro.** `const def: FractionDefinition = { a: 1, b: 2 }`.

### F5. `CreateUnitOptions` is `{ override?: boolean }` only

**Severity:** major

**Evidence.** mathjs:

```ts
export interface CreateUnitOptions {
  prefixes?: 'none' | 'short' | 'long' | 'binary_short' | 'binary_long';
  aliases?: string[];
  offset?: number;
  override?: boolean;
}
```

Native `CreateUnitOptions` in `core/src/types/unit/unit-types.ts` has only `override`. The other fields live on `CreateUnitDefObject` (`UnitDefinition`).

```
compat/tests/wp2-consumer-type-names.test.ts(90,7): error TS2353: 'prefixes' does not exist in type 'CreateUnitOptions'.
```

**Repro.** `const opts: CreateUnitOptions = { prefixes: 'short', override: true }`.

### F6. `MathJSON` is generic `JsonTagged`, not unit JSON

**Severity:** major

**Evidence.** mathjs `MathJSON` is `{ mathjs?: string; value: number; unit: string; fixPrefix?: boolean }` (unit `toJSON`). Compat aliases `JsonTagged` (`{ mathts: T } | { mathjs: T }` plus an empty object). Excess fields and `.unit` fail.

```
compat/tests/wp2-consumer-type-names.test.ts(120,46): error TS2353: 'value' does not exist in type '{ readonly mathjs: string; ... } & object'.
compat/tests/wp2-consumer-type-names.test.ts(121,35): error TS2339: Property 'unit' does not exist on type 'JsonTagged'.
```

**Repro.** `const json: MathJSON = { mathjs: 'Unit', value: 5.2, unit: 'inch' }; json.unit`.

### F7. `UnitComponent.prefix` is `PrefixDef`, not `string`

**Severity:** major

**Evidence.** mathjs `UnitComponent.prefix` is `string`. Native `UnitComponent.prefix` is `PrefixDef` (`name`/`value`/`scientific`).

```
compat/tests/wp2-consumer-type-names.test.ts(137,7): error TS2322: Type 'string' is not assignable to type 'PrefixDef'.
```

**Repro.** `const c: UnitComponent = { power: 1, prefix: 'k', unit: { ... } }`.

### F8. `FormatOptions` omits mathjs `fraction` (and BigNumber precision)

**Severity:** major

**Evidence.** mathjs `FormatOptions` includes `fraction?: string` and `precision?: number | BigNumber`. Native `core/src/numeric/number.ts` `FormatOptions` is `{ notation, precision?: number, wordSize, lowerExp, upperExp }`. `{ notation: 'fixed', precision: 3 }` works. Adding `fraction: 'ratio'` does not.

```
compat/tests/wp2-consumer-type-names.test.ts(42,7): error TS2353: 'fraction' does not exist in type 'FormatOptions'.
```

**Repro.** `const o: FormatOptions = { notation: 'fixed', precision: 3, fraction: 'ratio' }`.

### F9. `MatrixCtor` is `typeof` the matrix-package class, not the named compat `Matrix`

**Severity:** minor

**Evidence.**

```
compat/tests/wp2-consumer-type-names.test.ts(166,11): error TS2322: Type 'new () => { type: string; isMatrix: boolean; }' is not assignable to type 'typeof Matrix'.
```

`export type MatrixCtor = typeof import('@danielsimonjr/mathts-matrix').Matrix` while `import { Matrix } from '@danielsimonjr/mathts-compat'` is the named stub in `instance-symbols.ts`.

**Repro.** `const matrixCtor: MatrixCtor = Matrix`.

### F10. New public type names on native packages

**Severity:** minor

**Evidence.** WP2 exported `ParseOptions` from `@danielsimonjr/mathts-expression`, `ImportObject` / `ChainInstance` / `SimplifyOptions` from `@danielsimonjr/mathts-functions`, and `UnitSystemName` from core unit types / `/internal`. `tools/test/export-lock.json` was updated. These are type-only (no new runtime JS for the names themselves). They are still a public-surface expansion of packages that are not the compat shim.

Not a leak of private implementation names into the compat value namespace. The export lock records them as `kind: "type"`.

### F11. `ParseOptions` duplicate allowlist is justified

**Severity:** note (not a dodge)

**Evidence.** `core/src/types/unit/unit-types.ts` `ParseOptions` is `{ allowNoUnits?, affine? }` for `Unit.parse`. `expression/src/parse.ts` `ParseOptions` is `{ nodes?: Record<string, NodeConstructor> }` for the expression parser. mathjs public `ParseOptions` is the expression one. The allowlist entry names both files and the reason. Merging them would be the dodge.

Native `nodes` is constructors (matches the parser). mathjs types that field as `Record<string, MathNode>` (instances). That is a mathjs `.d.ts` inaccuracy, not a WP2 invention. Not scored as a fix.

### F12. Deferring the 15 node `*Ctor` aliases matches the plan and mathjs tests

**Severity:** note (accepted)

**Evidence.** mathjs 15.3.0 `test/typescript-tests/` contains only `testTypes.ts`. That file imports `Node`, `AccessorNode`, `ArrayNode`, … as **values**. It does not import `AccessorNodeCtor` or any other `*Ctor`. A search of that file for `Ctor` is empty. The plan: "`*Ctor` aliases ship only when a consumer import is cited." NodeCtor / MatrixCtor / UnitCtor remain in the required `absentTs2614` set and are shipped.

The 15 deferred names still appear as TS2724 on the 94-name scan. That is in-plan.

### F13. `MathJsStatic` as a type alias of the `MathJsInstance` interface matches mathjs

**Severity:** note (accepted)

**Evidence.** mathjs 15.3.0: `export type MathJsStatic = MathJsInstance` (deprecated since v12). `MathJsInstance` stays an `interface` in `instance-core.ts`, so `declare module` augmentation of **that** name still works. Augmenting `MathJsStatic` would fail here and on mathjs.

### F14. Aliases that match mathjs consumer literals

**Severity:** note (passing)

`bunx tsc -p compat/tsconfig.test.json` did **not** report errors for:

- `ImportOptions { override: true, silent: false, wrap: false }`
- `ImportObject { hello: (x: number) => x + 1 }` (index signature; slightly stricter than mathjs `any`, still usable)
- `SimplifyOptions` including `context.add.{trivial,total,commutative,associative}`
- `UnitDefinition { definition, prefixes, offset, aliases, baseName }`
- `BaseUnit`, `UnitSystemName`, `ParseOptions { nodes: {} }`, `MathExpression`, `NoLiteralType<2>`
- `NodeCtor = Node`, `UnitCtor = Unit`, `UnitStatic = Unit`

### F15. No `any`, `@ts-ignore`, skipped tests, or widened tolerances in WP2

**Severity:** note

The implementation commits add type aliases, export-lock rows, one duplicate-allowlist entry, and JSDoc. No runtime behavior change in the factory bodies beyond exporting existing types. Challenge tests use no `any` / `@ts-ignore` / `@ts-expect-error`.

## What a fix should change

Keep each public name an alias of a **mathjs-shaped** native type, or a thin compat type that matches `mathjs/types/index.d.ts` without copying the whole mathjs file:

1. `MathJsChain` — a chain interface with callable methods (or the functions chain type that `chain()` actually returns), not `ChainInstance`'s index signature.
2. `Distribution` — RNG `{ random, randomInt, pickRandom }`, not `dist-objects`.
3. `FactoryFunction` / `FactoryFunctionMap` — callable `(scope) => T` (the `core/src/factory.ts` helper type, not the registry record).
4. `FractionDefinition` — `{ a: number; b: number }`.
5. `CreateUnitOptions` — prefixes / aliases / offset / override.
6. `MathJSON` — unit JSON (`value`, `unit`, `fixPrefix`, mathjs tag), not bare `JsonTagged`.
7. `UnitComponent.prefix` — `string` (or a compat view of `PrefixDef`).
8. `FormatOptions` — at least `fraction?: string`; precision as number is enough if BigNumber is accepted structurally later.
9. `MatrixCtor` — `typeof` the named compat `Matrix` value, or a constructor interface `new (): Matrix`.

Do not merge the two native `ParseOptions` bags. Do not ship the 15 node `*Ctor` names without a cited consumer import.

## Review resolution

Reviewer: B-Team fixer on the same branch. `bunx tsc -p compat/tsconfig.test.json` reports 0 errors. `compat/tests/wp2-consumer-type-names.test.ts` and `compat/tests/public-type-names-2484.test.ts` pass (14 tests). Native `FactoryFunction`, `IFraction`, `FormatOptions`, `UnitComponent`, and the pdf/cdf `Distribution` are unchanged.

| Finding | Verdict  | Change                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Evidence                                                                                                                                                                                                               |
| ------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| F1      | ACCEPTED | `MathJsChain` is `Chain` from `compat/src/chain-types.ts`, the type `chain()` returns. Methods resolve through `(...args: unknown[]) => Chain`, so `add` and `done` are callable. A mapped `(...args: unknown[]) => MathJsChain` over `MathJsInstance` is not inhabited by `chain(1)` (numeric `done()` drops the string index). Intersecting that mapped type onto `Chain` widened every method and made the `vector-callback-type-consumer.mts` `@ts-expect-error` lines unused. | `const chained: MathJsChain = chain(1); chained.add(2)` type-checks; the test expects `done()` to be `3` and gets `3`. `tsc -p compat/tsconfig.test.json` is 0 errors, including the vector-callback file's neighbors. |
| F2      | ACCEPTED | Public `Distribution` is `{ random, randomInt, pickRandom }` with `unknown` parameters, in `compat/src/config-types.ts`. `functions/src/typed/dist-objects.ts` keeps the pdf/cdf interface.                                                                                                                                                                                                                                                                                        | Consumer object literal assigns; `dist.random(1)` is `0`.                                                                                                                                                              |
| F3      | ACCEPTED | Public `FactoryFunction<T>` is `(scope: Record<string, unknown>) => T`. `FactoryFunctionMap` nests that callable. Core registry `FactoryFunction` is not renamed.                                                                                                                                                                                                                                                                                                                  | `(_scope: Record<string, unknown>) => (x: number) => x + 1` assigns, and that value is a map entry.                                                                                                                    |
| F4      | ACCEPTED | Public `FractionDefinition` is `{ a: number; b: number }`. Core `IFraction` stays `{ numerator, denominator }`.                                                                                                                                                                                                                                                                                                                                                                    | `{ a: 1, b: 2 }` assigns; `a / b` is `0.5`.                                                                                                                                                                            |
| F5      | ACCEPTED | Public `CreateUnitOptions` extends the native `{ override?: boolean }` with `prefixes`, `aliases`, and `offset` from mathjs 15.3.0 `types/index.d.ts`.                                                                                                                                                                                                                                                                                                                             | `{ prefixes: 'short', aliases: ['k'], offset: 0, override: true }` assigns.                                                                                                                                            |
| F6      | ACCEPTED | Public `MathJSON` is the unit JSON object (`mathjs?`, `value`, `unit`, `fixPrefix?`). Native `UnitJSON` still has `skipSimp` and `unit: string \| null`.                                                                                                                                                                                                                                                                                                                           | `{ mathjs: 'Unit', value: 5.2, unit: 'inch', fixPrefix: false }` assigns and `json.unit` is `string`.                                                                                                                  |
| F7      | ACCEPTED | Public `UnitComponent.prefix` is `string`. `unit` is native `UnitDef`. Native `UnitComponent.prefix` stays `PrefixDef`.                                                                                                                                                                                                                                                                                                                                                            | `{ power: 1, prefix: 'k', unit: { ... } }` assigns and `prefix` reads as `string`.                                                                                                                                     |
| F8      | ACCEPTED | Public `FormatOptions` extends native number `FormatOptions` with `fraction?: string`.                                                                                                                                                                                                                                                                                                                                                                                             | `{ notation: 'fixed', precision: 3 }` and `{ notation: 'auto', precision: 3, fraction: 'ratio' }` both assign.                                                                                                         |
| F9      | ACCEPTED | `MatrixCtor` is `typeof` the named compat `Matrix` (`instance-symbols.ts`), the constructor the test binds.                                                                                                                                                                                                                                                                                                                                                                        | `const matrixCtor: MatrixCtor = Matrix` type-checks.                                                                                                                                                                   |
| F10     | ACCEPTED | Dropped the new `ChainInstance` export from `@danielsimonjr/mathts-functions` and its export-lock row. `MathJsChain` no longer needs it. `ParseOptions`, `ImportObject`, `SimplifyOptions`, and `UnitSystemName` stay exported: the public aliases are those native types, they are `kind: "type"`, and the plan requires an alias of a native type.                                                                                                                               | `tools/test/export-lock.json` has no `ChainInstance`. The other four names remain `kind: "type"`.                                                                                                                      |
| F11     | REJECTED | The two `ParseOptions` bags stay separate. The allowlist reason now states why merging them would publish `Unit.parse` options as node constructors, and that mathjs types `nodes` as `MathNode` instances while the parser stores constructors.                                                                                                                                                                                                                                   | `duplicate-allowlist.json` still names `core/src/types/unit/unit-types.ts` and `expression/src/parse.ts`.                                                                                                              |
| F12     | REJECTED | The 15 node `*Ctor` aliases stay unshipped. mathjs `testTypes.ts` imports node classes as values and never imports `AccessorNodeCtor`.                                                                                                                                                                                                                                                                                                                                             | `NodeCtor`, `MatrixCtor`, and `UnitCtor` remain the only `*Ctor` names in the 23-name set.                                                                                                                             |
| F13     | REJECTED | `MathJsStatic` stays `export type { MathJsInstance as MathJsStatic }`. `MathJsInstance` stays an interface.                                                                                                                                                                                                                                                                                                                                                                        | `MathJsStatic extends MathJsInstance` and the reverse are both true in `public-type-names-2484.test.ts`.                                                                                                               |
| F14     | REJECTED | Those aliases already matched the consumer literals. No change.                                                                                                                                                                                                                                                                                                                                                                                                                    | `tsc -p compat/tsconfig.test.json` reports 0 errors, including the F14 cases in the consumer test.                                                                                                                     |
| F15     | REJECTED | No `any`, `@ts-ignore`, `@ts-expect-error`, or skipped assertion was added. The consumer tests are unchanged.                                                                                                                                                                                                                                                                                                                                                                      | The implementation uses `unknown` and generics. The consumer file still has every original `expect`.                                                                                                                   |

## Repro

```bash
bunx turbo build --filter=@danielsimonjr/mathts-compat...
bunx tsc -p compat/tsconfig.test.json --pretty false
# errors in compat/tests/wp2-consumer-type-names.test.ts
```
