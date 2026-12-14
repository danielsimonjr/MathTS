---
'@danielsimonjr/mathts-compat': patch
---

`add` and `subtract` of a compat instance return the result of two numbers in their expression-scope wrapper instead of forwarding the call, so a tight loop of number adds runs at the speed of mathjs (Refs #2757).
