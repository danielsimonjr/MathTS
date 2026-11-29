---
'@danielsimonjr/mathts-core': minor
'@danielsimonjr/mathts-functions': minor
'@danielsimonjr/mathts-expression': minor
'@danielsimonjr/mathts-parser': minor
'@danielsimonjr/mathts-ast': minor
'@danielsimonjr/mathts-evaluator': minor
'@danielsimonjr/mathts-numbers': minor
'@danielsimonjr/mathts-units': minor
'@danielsimonjr/mathts-compat': patch
---

BREAKING: MathTS-owned names no longer carry the `mathjs` name, and the native JSON type key is `mathts` (#1800). No deprecated alias is kept.

Renames: `factory_mathjsCompat` is `factory_compatBridge` (`functions`); the matrix classes `MathJSDenseMatrix` / `MathJSSparseMatrix` are `BridgeDenseMatrix` / `BridgeSparseMatrix`, so `constructor.name` changes; `MathJsInstance` is `MathTSInstance`; the alias `MathJsConfig` of `core/internal` is removed (use `ConfigOptions`) and `createMathjsUnitClass` is `createCompatUnitClass`; `EvaluatePolicy` is `'safe' | 'compat'` (was `'safe' | 'mathjs'`) on `expression`, `parser`, `ast` and `evaluator`; the `createParse` option `mathjsSyntax` is `compatSyntax`.

JSON: `toJSON()` of every native type, and the `replacer` of `functions`, write `{ mathts: 'Complex', ... }` instead of `{ mathjs: 'Complex', ... }` (`numbers` and `units` re-export those types). Every native `reviver` / `fromJSON` reads both keys, so older JSON and JSON written by mathjs still revive. `compat` keeps writing the `mathjs` key and reads both; loading compat selects the `mathjs` key for the whole process, because it shares the native classes.

`docs/migration-guide.md` has the full old-to-new table.
