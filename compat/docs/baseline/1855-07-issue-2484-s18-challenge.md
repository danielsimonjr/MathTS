# Challenge: #2484 slice 18 (PR #2752) — Refs #2484, Refs #1855

Audit of `git diff origin/main...bdc4f0433`: no forbidden patterns, no budget/gate edits,
no changed expected values, no skipped tests, no closing keywords.

Runtime probes (pinned mathjs 15.3.0 vs compat dist, identical in every row):
`fraction('3',2)`, `fraction(3,'2')`, `fraction('-0',2)`, `fraction('0.5',2)` (both throw
"Parameters must be integer"), `fraction('3',0)` (both "Division by Zero"),
`rationalize(s,true)` keys/expression/coefficients, `rationalize(node)`,
`rationalize(s,{y:2},true)`, `rationalize(s,false)`, `rationalize(s,true,true)` (both throw
TypeError "Too many arguments"), `splitUnit` with Unit parts, empty parts, unitless value.

Type probes (strict NodeNext, `tsc --ignoreConfig`): `fraction(3,'2')`, `splitUnit(u,[Unit])`,
`chain(s).rationalize({}, booleanVar)` compile.

## Findings

- F1 (nit, compat/src/instance-core.ts:326): `math.rationalize('x', true, true)` falls through
  to the `typeof mathFunctions.rationalize` member of the intersection and types as `unknown`
  (TS2571 on property access) instead of an overload error. Both runtimes throw, and mathjs's
  declaration accepts it, so no behaviour gap; no failing test written.

No gap against mathjs behaviour found; strict fixture remainder (68 vs 8) and the 15 `*Ctor`
aliases stay open as recorded by the coder.

## Review resolution (pass 3)

- F1: **Fixed.** Root cause: `rationalize` on the instance was `CompatRationalize & typeof
mathFunctions.rationalize`, so a call no `CompatRationalize` overload matched fell through
  to the untyped native member. The intersection is removed and `CompatRationalize` gains a
  non-literal-`boolean` `detailed` overload returning `MathNode | RationalizeDetails`
  (mathjs 15.3.0 accepts that call shape too). `rationalize(s, true, true)` now types as that
  union instead of `unknown`; a `boolean` variable `detailed` is pinned in
  `compat/tests/symbolic-unit-chain-2484-s18-type-consumer.mts`. Strict fixture: 68 (unchanged).
