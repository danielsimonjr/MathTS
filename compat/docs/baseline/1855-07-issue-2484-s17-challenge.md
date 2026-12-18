# #2484 slice 17 challenge (Refs #2484, Refs #1855)

Branch `gemini/1855-07-issue-2484-s17-strict-fixture`, PR #2750, audited at `cca25bcfc`.

Hard-rule audit of `git diff origin/main...HEAD`: no forbidden patterns, no closing keywords, no budget/gate/tolerance edits, no `.skip(`, no changed expected values.

## Findings

- **F1 (medium)** `compat/src/chain-types.ts` (`K extends 'index'` branch): compat declares chain `index` as `(...ranges: unknown[]) => MathJsChain<Index>`. mathjs 15.3.0 declares `index(this: MathJsChain<any[]>): MathJsChain<Index>` (`types/index.d.ts:5252`, no arguments), and both runtimes throw `chain function index cannot match rest parameter between chain value and additional arguments.` for `math.chain([1, 2]).index(0)`. compat's declaration accepts a call that always throws. Failing test: `compat/tests/conversion-chain-2484-s17-challenge.test.ts` (runtime row passes in both; type row fails: `bunx tsc ... conversion-chain-2484-s17-challenge-invalid.mts` exits 0).
  - **Fixed** (reviewer): `index` is now `() => MathJsChain<CompatIndexToken>` and is listed in `ArgumentlessMethod`, so `ValueChainMembers` no longer intersects it with the generic rest-argument overload. Both rows of the challenge test pass; `chain([12, 13, 14]).index()` still types as `MathJsChain<Index>`; compat test typecheck clean; strict fixture unchanged at 72 (pinned mathjs 8).

## Checked, no gap

- `numeric` results (`number`/`bigint`/`BigNumber`/`Fraction`): kinds, `-0`→BigNumber sign, `0.1`→Fraction, `1e-30` BigNumber→number, `-0`→bigint, Fraction 1/3→BigNumber: identical strings in both runtimes.
- `numeric(12n, …)`: both runtimes throw the same TypeError; mathjs's declaration also accepts bigint input, so compat's union result is not stricter than mathjs.
- `chain(2).index()` (non-array held value): mathjs's declaration rejects it but both runtimes return an Index; compat accepting it matches runtime.
