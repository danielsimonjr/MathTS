---
'@danielsimonjr/mathts-functions': patch
---

The namespace of a default `evaluate`, `compileExpr`, `parser` and `worksheet` holds math values and functions that are synchronous and stateless. The internal `factory_*` names, the objects that group functions (`math`, `scipyConstants`, `$UnitSystem`, the `typed*` groups) and the functions that change process-wide settings (`setUnitSystem`, `newUnitSystem`, `removeUnit`, `setExchangeRates`, `seedProbabilityRng`, `setRandomGeneratorState`, the pool functions, ...) are undefined names there. The host calls them directly, as before. An asynchronous function (`chiSquareTest`, `pageRank`, ...) throws a `TypeError` in the call instead of giving a promise that the expression cannot wait for. `{ unsafe: true }` is unchanged.
