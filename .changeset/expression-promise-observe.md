---
'@danielsimonjr/mathts-expression': patch
'@danielsimonjr/mathts-functions': patch
'@danielsimonjr/mathts-compat': patch
---

When an expression reads a promise from the scope, or calls a function that returns one, the evaluator observes a rejection. A caller that ignores the result no longer ends the process. A caller that awaits the same promise still receives the rejection or the fulfilled value.
