# Challenge: #2682 slice 21 (PR #2744, filter design moved to the native layer, now in `signal/filter-design.ts`)

Refs #2682, Refs #1855. Challenger pass on head `d5ef1dc65`.

## Audit

- Commit `d4b0e6ba3` is a pure `git mv` (0 lines changed); edits are in later commits, as the issue requires.
- Added lines have no forbidden casts, ignores, skips or closing keywords. The diff removes the old `as unknown as` on `inv`.
- Test edits change only import paths. No expected value changes.
- No changes to `bundle-budget.json` or `wall-clock-gates.json`. The layers baseline only shrinks: 3 edges removed, none added.
- The functions under test are not mathjs functions. The compat surface (export lock) is unchanged.

## Probes (branch vs `origin/main` source, same output)

`lfilterZi([1,2],[1,0.5])` = `[1]`; pole at z=1 gives a `NumericError` (singular); a NaN or Infinity
denominator gives "non-finite steady state"; `lfilterZi([1],[1])` = `[]`; `filtfilt([.5,.5],[1],1..8)` = the ramp.

## Findings

- F1 (nit), `functions/src/composite/signal-filter-extra.ts` (`_inv`): the new `TypeError` for a non-numeric
  `inv` result is thrown inside `lfilterZiValue`'s `try`. The `catch` turns it into the "singular" `NumericError`,
  so its message is never seen. It is also unreachable for `number[][]` input, so no test can reach it.
  Behaviour does not change. No failing test is possible.

No behaviour gaps. No failing tests added.

## Reviewer resolution

- F1: Fixed. `_inv` is removed; `lfilterZiValue` calls `inv` inside the `try` (only a singular solve maps to
  the `NumericError`) and checks the result with `isNumberRows` after it, so the `TypeError` is no longer
  swallowed. Behaviour for number input is unchanged (filter tests pass).
