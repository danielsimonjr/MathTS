# Challenge: item 07 (#2484) slice 5 (PR #2716)

Reviewed `git diff origin/main...HEAD` at `955fbda8d` (docs + changelog fragment only). Hard rules: no forbidden patterns, no budget/threshold edits, no closing keywords, no test changes. Strict fixture re-run (`run-strict.sh`): 172 compat / 8 mathjs, as claimed.

## Findings

- **F1 (medium, docs accuracy)** `compat/docs/baseline/issue-2484-declaration-audit-2026-12-10.md` section 5, `TS2578` row. It says "both runtimes accept the string (`sqrt('4')` = 2)". The six lines (fixture 92, 94, 96, 105, 107, 109) are `add`/`multiply` calls, not `sqrt`. On 4 of them (94, 96, 107, 109: `add(2,'3 + 5')`, `add(2,'3 cm')`, `multiply(2,'3 + 5')`, `multiply(2,'3 cm')`), both runtimes THROW `Error: Cannot convert "3 cm" to a number` (probe: `node -e` with pinned mathjs and `create(all)` from compat). So for these 4 lines, "both runtimes accept" is false. They are a fixable declaration gap: compat accepts `string` operands that mathjs rejects. Only 92/105 (`'3'`, `'2'`) run.
- **F2 (high, acceptance)** The issue acceptance says "no regression versus the last recorded 59". The current figure is 172. Section 3 explains 190 vs 59 (135 `TS2315` from the alias), but 119 chain `TS2554` plus 22 other fixable diagnostics are still open. So the acceptance is not met. `completes_issue` must stay false.
- **F3 (low)** The probe block in section 5 is pseudo-code (a `node -e` string with comments and `...`) and cannot be run as written. The evidence cannot be reproduced from the doc.

No runtime gap was found: rank-one axis-0 `max`/`variance`/`sum`, scalar `subset`, `pi` under BigNumber and the string-operand throws match mathjs. So no failing runtime test was added. F1 is a type-level gap, and type tests that would pin it require `@ts-expect-error`, which this run forbids.
