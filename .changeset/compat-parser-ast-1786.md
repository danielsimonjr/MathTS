---
'@danielsimonjr/mathts-compat': patch
'@danielsimonjr/mathts-expression': minor
'@danielsimonjr/mathts-functions': patch
---

Parser, `evaluate`, `compile`, `parser()` and AST node parity with mathjs 15.3.0 (#1786, #1843 rows 1 and 6). compat builds its node classes under an opt-in mathjs policy of the expression package (`compatSyntax: true`: the mathjs member-access rules, tokenizer and LaTeX output); the default of the expression package is unchanged, except that both member-access rule sets refuse `Object.prototype` and `Array.prototype` as a receiver and the default `createParse` builds default-policy nodes even for a scope that carries mathjs-policy node classes. `OperatorNode` lists its own keys in the mathjs order, and `errorTransform` keeps an `IndexError` without an upper bound without one. The compat matrix bridge of functions reports a negative index with the axis length on reads and assignments.
