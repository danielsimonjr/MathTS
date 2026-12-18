# #2484 slice 3 challenge (PR #2712, head b29530304)

Refs #2484, Refs #1855. Audit of `git diff origin/main...HEAD`.

## Hard-rule audit

No forbidden patterns in added lines, no budget/gate edits, no closing keywords, no skipped tests, no changed expected values.

## Runtime probes (pinned mathjs 15.3.0 against compat/dist, `node /tmp/p2484.mjs <module>`)

The outputs are identical: `FunctionNode('cos', [])` has `fn.type` SymbolNode; `RelationalNode` has `conditionals`/`isRelationalNode`; `evaluate('1;2')` gives entries `[2]`, `String` gives `[2]`, `toJSON` gives `{"mathjs":"ResultSet","entries":[2]}`. The errors match: `new FunctionNode(5, [])` throws TypeError `Node expected as parameter "fn"`, `new RelationalNode('smaller', [])` throws TypeError `Parameter conditionals must be an array`, `new Help()` throws Error `Argument "doc" missing`. `node.comment` is `undefined` in both runtimes.

## Findings

- **F1 (medium, declaration wrong vs both runtimes)**: `functions/src/type/resultset/ResultSet.ts:10` `ResultSetJSON = JsonTagged<'ResultSet', …>` resolves to `{ mathts: 'ResultSet'; mathjs?: undefined; entries }`. The type is now public as compat `ResultSet['toJSON']`. Compat sets the JSON key to `mathjs` (`compat/src/serialization.ts`), so the runtime returns `{ mathjs: 'ResultSet', entries }`, the same as mathjs. A consumer's typed read of `json.mathjs` is rejected. Failing test: `compat/tests/issue-2484-s3-challenge.test.ts`. The runtime passes, and `tsc -p compat/tsconfig.test.json` fails with TS2322 at line 16.
- **F2 (info, already in `remaining`)**: strict tsc (NodeNext) reports that neither direction is assignable for compat↔mathjs `FunctionNode`, `RelationalNode`, `ResultSet` and `Help`. The causes are the missing `comment` (mathjs declares `comment: string`, but both runtimes give `undefined`, so mathjs contradicts both runtimes), compat's extra `type`/`isResultSet`/`doc`/`isHelp` and native private members, and `Help.toJSON` (mathjs declares `string`, but both runtimes return an object). These are not compat bugs except where F1 applies.
- **F3 (nit)**: `compat/src/named-instance-exports.ts` has two consecutive JSDoc blocks before `namedHelpClass`; the first is stale.

## Resolution (reviewer pass)

- **F1: Fixed.** `compat/src/compat-result-set.ts` now types the compat class as `CompatResultSetClass`, whose instances declare `toJSON(): { mathjs: 'ResultSet'; entries: unknown[] }`. A runtime type guard (`serializesWith`) checks that the patched prototype method is installed, so the type needs no cast. `instance-symbols.ts` takes `ResultSet` from this type instead of the native factory type. The native `ResultSetJSON` is unchanged, because the native runtime writes the process key. `tsc -p compat/tsconfig.test.json` reports 0 errors, and `bun test compat/tests/issue-2484-s3-challenge.test.ts` passes.
- **F2: Invalid as a compat defect (info).** Both runtimes contradict the mathjs declarations (`comment` is `undefined`, and `Help.toJSON` returns an object). The record is in the declaration audit. No change.
- **F3: Fixed.** The stale JSDoc before `namedHelpClass` was removed.
