# #2484 slice 14 challenge (Refs #2484, Refs #1855)

Audit of `82ee5bbc6` (instance `createUnit` typed as `Unit`) against pinned mathjs 15.3.0.

Hard-rule audit: no forbidden patterns, no closing keywords, no budget, tolerance or expected-value edits, no skipped tests.

Runtime probes (mathjs vs compat, identical): `createUnit({})` returns `undefined` in both (mathjs declares `Unit`; compat follows the declaration); name only, string definition, `{override: true}` all return a `Unit`; a duplicate name throws `Error: Cannot create unit "meter": a unit with that name already exists` in both.

## Findings

- **F1 (medium)** `compat/src/config-types.ts:69`: the override covers only the instance member. The named export `createUnit` from `@danielsimonjr/mathts-compat` is still declared to return `unknown`; mathjs 15.3.0 declares it as `Unit` (`types/index.d.ts` static export, same overloads as line 761), and both runtimes return a `Unit`. `const u: Unit = createUnit('a', '1 m')` gives TS2322 under strict NodeNext. Failing test: `compat/tests/create-unit-2484-s14-challenge.test.ts` (fixture `create-unit-2484-s14-challenge-consumer.mts`).

## Resolution (reviewer pass)

- **F1: Fixed.** `compat/src/named-dispatch-exports.ts`: `namedCreateUnit` is declared as `CompatCreateUnit` (the instance type), a declaration-only change. `bun test compat/tests/create-unit-2484-s14-challenge.test.ts`: 2 pass, 0 fail. Strict NodeNext fixture: 85 compat diagnostics (pinned mathjs 8), unchanged by this fix.
