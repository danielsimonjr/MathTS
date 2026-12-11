# #2484 slice 6 challenge: chain members from instance overloads (PR #2718)

Refs #2484, Refs #1855. Branch `gemini/1855-07-issue-2484-s6-chain-arity`, audited at `88ba59ff5`.

## Audit

- Hard rules: no forbidden pattern in added code (the one `@ts-expect-error` hit is prose in the baseline `.md`), no budget/gate file changed, no closing keyword, no skipped test, no changed expected value.
- Strict fixture (`run-strict.sh`, after `bun run build`): **133** compat vs 8 pinned mathjs, as the PR states.
- `bun test compat/tests/chain-generic-2484-s4-challenge.test.ts`: pass. `bunx tsc -p compat/tsconfig.test.json --noEmit`: 0 errors. PR checks: all pass.
- Probes that agree (type matches or is a sound superset of runtime of both libraries): `chain(-1).log/log10/log2/log1p/acosh/atanh()` -> `number | Complex` (runtime Complex); `chain(-1).nthRoot(2)` throws in both; `chain(2n).add(3n)` bigint; `chain(complex).abs()` number; `declare module` augmentation `myFn(x: number): string` gives `chain(1).myFn().done(): string`; `chain(-1).sqrt()` number (runtime Complex) matches the mathjs declaration.
- No instance function in `compat/dist` has more than 25 consecutive call signatures, so the 40-signature truncation does not apply today.

## Findings

Each is pinned in `compat/tests/chain-members-2484-s6-challenge-gaps.mts` (fails on compat with 5 `TS2322`; the same file importing `mathjs` compiles clean; both runtimes return the asserted type). The file is not wired into a vitest runner. Reproduce:
`bunx tsc --ignoreConfig --noEmit --strict --module nodenext --moduleResolution nodenext --skipLibCheck compat/tests/chain-members-2484-s6-challenge-gaps.mts`

| id  | severity | evidence                                                                                                                                        |
| --- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| F1  | low      | Chain types inherit every wide/`unknown` instance overload; the PR doc lists them as instance gaps (80 `TS2554`). F2-F5 are concrete instances. |
| F2  | low      | `chain(fraction(1,2)).abs().done()` is `unknown`; mathjs `Fraction`; runtime Fraction in both.                                                  |
| F3  | low      | `chain(matrix).multiply(matrix).done()` is `unknown`; mathjs `Matrix`; runtime DenseMatrix in both.                                             |
| F4  | low      | `chain(1).typeOf().done()` is `unknown`; mathjs `string`; runtime `'number'` in both.                                                           |
| F5  | low      | `chain(bignumber(2)).sqrt()` is `number \| BigNumber \| Complex`, `.round()` is `unknown`; mathjs `BigNumber`; runtime BigNumber in both.       |

No finding shows a chain type that contradicts runtime. Verdict: the PR is a sound improvement (172 -> 133); #2484 is not complete (133 strict diagnostics remain, versus the 59 last recorded before the chain slices).
