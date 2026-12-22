---
'@danielsimonjr/mathts-expression': minor
'@danielsimonjr/mathts-functions': minor
---

Add constant `parsimony`, custom `complexityOf` hook, `iterations` (`'max-iterations'` stop reason), `cyclesPerGeneration`, `warmupMaxSize` (with optional `effectiveMaxSize` parameter on `scalarGrammarAccepts`), and `(loss, complexity) => boolean` `earlyStop.when` predicate to `searchScalars` / `runScalarSearch` (#1650).
