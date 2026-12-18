# 1855 item 07 (#2484) slice 4: challenge record

Branch `gemini/1855-2484-s4-strict-fixture` (PR #2714, head `d23aa9a6e`). Refs #2484, Refs #1855.

Audit of `git diff origin/main...HEAD`: no forbidden patterns, no budget/gate edits, no closing keywords, no changed expected values, no skips.

Fixture: `compat/tests/chain-generic-2484-s4-type-consumer.mts`, run by `compat/tests/chain-generic-2484-s4-challenge.test.ts`
(strict NodeNext `tsc`). The same statements importing `mathjs` compile with 0 diagnostics.

| ID  | Severity | Location                       | Evidence (compat diagnostic)                                                                         |
| --- | -------- | ------------------------------ | ---------------------------------------------------------------------------------------------------- |
| F1  | medium   | `compat/src/chain-types.ts:39` | `held.add(4)` on `MathJsChain<number>`: `Chain` not assignable to `MathJsChain<number>` (mathjs: OK) |
| F2  | medium   | `compat/src/chain-types.ts:39` | `held.add(4).done()`: `unknown` not assignable to `number`                                           |
| F3  | medium   | `compat/src/chain-types.ts:39` | `chain(3).sqrt().done()`: `unknown` not assignable to `number`                                       |
| F4  | low      | `compat/src/chain-types.ts:39` | `chain(3).format({}).done()`: `unknown` not assignable to `string`                                   |

Root: `MathJsChain<T>` only types `done()`; methods resolve through `ChainMethods` `(...args: unknown[]) => Chain`, so `T` is lost after the first call. This is the 125 TS2554 family the coder recorded as remaining; the PR is a strict improvement (187 -> 178) but does not complete #2484.

Checked and matching mathjs: `MathJsChain<number> = chain('abc')` rejected; `MathJsChain<number>` not assignable to `MathJsChain<string>`; `chain([1,2])` assignable to `MathJsChain<number[]>`.

## Review resolution (2026-12-11)

| ID  | Status | Evidence                                                                                                                            |
| --- | ------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| F1  | Fixed  | `MathJsChain<number>` number methods return `MathJsChain<number>` (`ValueChainMethods`, `compat/src/chain-types.ts`).               |
| F2  | Fixed  | Same root: `held.add(4).done()` is `number`.                                                                                        |
| F3  | Fixed  | The typed `chain(3)` factory result (`FractionPartChain<number>`) carries `ValueChainMethods<number>`; `sqrt().done()` is `number`. |
| F4  | Fixed  | `format` returns `MathJsChain<string>` on every chain.                                                                              |

`bun test compat/tests/chain-generic-2484-s4-challenge.test.ts` passes (0 diagnostics); bare `MathJsChain` stays the open `Chain` (`unknown extends TValue`). Strict fixture 178 -> 172.
