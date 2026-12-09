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

**Evidence.** mathjs `FormatOptions` includes `fraction?: string` and `precision?: number | BigNumber`. Native `core/src/number.ts` `FormatOptions` is `{ notation, precision?: number, wordSize, lowerExp, upperExp }`. `{ notation: 'fixed', precision: 3 }` works. Adding `fraction: 'ratio'` does not.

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

## Repro

```bash
bunx turbo build --filter=@danielsimonjr/mathts-compat...
bunx tsc -p compat/tsconfig.test.json --pretty false
# errors in compat/tests/wp2-consumer-type-names.test.ts
```
