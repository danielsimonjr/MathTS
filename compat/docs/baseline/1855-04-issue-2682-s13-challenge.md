# Challenge: item 04 (#2682) slice 13 — support barrel (PR #2719)

Refs #2682, Refs #1855

## Audit

- Diff: `functions/src/support/index.ts` (new), `functions/src/index.ts` (-81 lines, `export * from './support/index.js'`), baseline `directIndexExports` 26 -> 13, changelog fragment.
- Pure move: every moved line is identical apart from `./` -> `../` specifiers.
- No forbidden patterns, no closing keywords, no budget/tolerance/test edits.
- Star-export collision check: none of the support names (`chain`, `config`, `isMatrix`, `help`, ...) is exported by the explicit factories list or the `typed`/`native`/`cas` star barrels (an ambiguous `export *` name would be silently dropped; tsc also reports TS2308). `chain` resolves to the native chain (`chain(3).add(2).done() === 5`).
- `node tools/test/check-export-lock.mjs`: OK, 5712 names.
- `node tools/test/functions-layers.mjs`: `./support/index.js` is a declared barrel; no new violations.
- `functions/ARCHITECTURE.md` documents `src/support/`.
- CI on PR #2719: 11 pass, 2 skipping, 0 fail.

## Findings

None. No compat-observable behavior changes (functions dist namespace unchanged), so no failing mathjs-pinned test could be written.

## Remaining on #2682

13 direct re-exports in `functions/src/index.ts` (step PR 12 part 2), then PR 13 and PR 14.

## Reviewer (pass 3)

No findings to fix. Merged `origin/main` (f13e5036e); re-ran `bun run build`, `check-export-lock` (OK, 5712), `functions-layers` (no new violations), `gen-internal-names --check` / `gen-parity-names --check` (OK), compat `bun run typecheck` (0), `error-mapping-1799` (89/0), `bun run prepush` (OK, budget unchanged).
