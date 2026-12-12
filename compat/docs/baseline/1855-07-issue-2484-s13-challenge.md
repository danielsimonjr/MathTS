# #2484 slice 13 challenge (Refs #2484, Refs #1855)

Audited PR #2739 (head 415740472) against origin/main. No forbidden patterns,
no closing keywords, bundle-budget and wall-clock-gates untouched, no expected
values changed.

## F1 (medium) nested `boolean` arrays typed as flat

`functions/src/factories/index.ts:2466` declares
`boolean(x: readonly unknown[]): boolean[]`. Both runtimes return a nested
array for a nested input:

```
node -e "console.log(JSON.stringify(require('mathjs').boolean([[1,0],[0,2]])))"
# [[true,false],[false,true]]   (compat: identical)
```

So `math.boolean([[1,0],[0,2]])[0]` is typed `boolean` but is `boolean[]`.
Failing pin: `compat/tests/chain-clone-boolean-2484-s13-challenge-type-consumer.mts`
(run by `bun test compat/tests/chain-generic-2484-s4-challenge.test.ts`:
`TS2322: Type 'boolean' is not assignable to type 'boolean[]'`).
mathjs declares `boolean(x: MathCollection): MathCollection`; a nested-array
generic (or `MathCollection`-style result) is needed.

## Not findings

- `clone` chain `<Held>(this: { done(): Held }) => MathJsChain<Held>`: probed
  number, BigNumber, Unit; matches runtime.

## Review resolution (pass 3)

- F1: **Fixed.** `boolean` now has array overloads for depth 3, 2 and 1
  (`boolean[][][]`, `boolean[][]`, `boolean[]`, deepest first) in
  `functions/src/factories/index.ts`, matching the runtime nesting of both
  mathjs 15.3.0 and compat. A generic recursive overload was tried first and
  rejected: the chain overload extraction (`compat/src/chain-types.ts`) erases
  generic overloads, which broke `chain(true).boolean()` (s6 fixture TS2322).
  The challenge pin now compiles; `boolean([1, 0])` stays `boolean[]`.
