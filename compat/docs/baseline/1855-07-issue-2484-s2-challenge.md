# Challenger Review: Item 07 (#2484) Slice 2 — 7 non-`*Ctor` public types

- **PR**: #2708 (`gemini/1855-issue-2484-s2-non-ctor-types`, audited at `0ef839bae89fdd87a9d13dc495a23729182d0521`)
- **Refs**: Refs #2484, Refs #1855
- **Failing test added**: `compat/tests/issue-2484-s2-challenge.test.ts`

## Hard-Rule Audit

- Issue references (PR title, body, commits): `Refs #2484`, `Refs #1855` only; no closing keywords. PASS.
- `tools/test/bundle-budget.json` and `tools/test/wall-clock-gates.json`: untouched. PASS.
- Forbidden TypeScript patterns in added lines (`as unknown as`, `as any`, `<any>`, `: any`, `@ts-ignore`, `@ts-expect-error`, `@ts-nocheck`, `.skip(`): none. PASS.
- Changelog fragment (`changelog-fragments/2026-12-10-compat-export-non-ctor-public-types-2484.md`) and `tools/test/export-lock.json` (7 new `kind: "type"` rows): present and scoped. PASS.

## Findings

### F1 (High) — `Simplify` returns `unknown` instead of `MathNode`

- **Location**: `compat/src/expression-types.ts:57-60` (`CompatSimplify` / `Simplify`)
- **Evidence**:
  - In `node_modules/mathjs/types/index.d.ts:4805-4820`, every overload of `Simplify` returns `MathNode`.
  - At runtime, both `mathjs.isNode(mathjs.simplify('x + x'))` and `compat.isNode(compat.simplify('x + x'))` return `true`.
  - In compat, `Simplify` is aliased to `CompatSimplify = NativeSimplify & { rules: SimplifyRule[] }`, where `NativeSimplify` returns `unknown`.
  - Assigning `const n1: MathNode = simplifyFn('x + x')`, `simplifyFn('x + x', simplifyFn.rules, { x: 1 }, opts)`, or `simplifyFn('x + x', { x: 1 }, opts)` fails `tsc` with:
    `TS2322: Type 'unknown' is not assignable to type 'MathNode'.`
  - The coder's test in `compat/tests/wp2-consumer-type-names.test.ts:215` masked this by wrapping the result in `String(simplifyFn('x + x'))`.

### F2 (Medium) — `ParseFunction` rejects `MathExpression` and `MathExpression[]`

- **Location**: `compat/src/expression-types.ts:351-356` (`CompatParse` / `ParseFunction`)
- **Evidence**:
  - In `node_modules/mathjs/types/index.d.ts:85-103`, `ParseFunction` has call signatures:
    `(expr: MathExpression, options?: ParseOptions): MathNode` and `(exprs: MathExpression[], options?: ParseOptions): MathNode[]`.
  - At runtime, both `mathjs.parse(mathjs.matrix(['1+1']))` and `compat.parse(compat.matrix(['1+1']))` succeed and produce `[1 + 1]`.
  - In compat, `ParseFunction` is aliased to `CompatParse`, which only accepts `string | string[]`. Calling `parseFn(expr)` with `expr: MathExpression` or `parseFn(exprs)` with `exprs: MathExpression[]` fails `tsc` with `TS2769: No overload matches this call`.
- **Note on upstream-only `ParseFunction.isHexDigit`**: `node_modules/mathjs/types/index.d.ts` also declares `isHexDigit(c: string): boolean` on `ParseFunction`, but runtime probing shows `mathjs.parse.isHexDigit` is `undefined` in `mathjs@15.3.0` (and absent in compat). Both runtimes expose the exact same keys (`isAlpha`, `isValidLatinOrGreek`, `isValidMathSymbol`, `isWhitespace`, `isDecimalMark`, `isDigitDot`, `isDigit`). Per the #2484 reconciliation rule, `isHexDigit` is NOT filed as a compat bug.

### F3 (Medium) — `compat`'s own `{ create, factory }` is not assignable to `MathJsFactory`

- **Location**: `compat/src/public-exports.ts:97-113` (`MathJsFactory`) vs `compat`'s exported `factory`
- **Evidence**:
  - Against `mathjs@15.3.0`, `const f: MathJsFactory = { create: mathjs.create, factory: mathjs.factory }` compiles with 0 errors.
  - Against compat, `const f: MathJsFactory = { create: compat.create, factory: compat.factory }` fails `tsc` with:
    `TS2322: Types of parameters 'dependencies' and 'dependencies' are incompatible. Type 'TDeps' is not assignable to type 'string[]'. The type 'readonly MathJsFunctionName[]' is 'readonly' and cannot be assigned to the mutable type 'string[]'.`
  - The coder's test only checked `MathJsFactory['create']` and never checked that compat's `{ create, factory }` satisfies `MathJsFactory`.
