---
'@danielsimonjr/mathts-compat': patch
'@danielsimonjr/mathts-functions': minor
---

compat `simplify`, `simplifyConstant`, `simplifyCore`, `derivative`, `resolve`, `rationalize`, `symbolicEqual` and `leafCount` return the strings and throw the errors of mathjs 15.3.0, on the named exports and on `create(all)` instances (#1790, #1846). compat builds them per instance from the rule list and the rule engine of `functions` alone, so `rationalize('-(x+1)^2 + x^2')` throws `Invalid ^ placing` and decimal expansions keep the last digit of mathjs. In `functions`, `derivative('acoth(x)', 'x')` is now `1 / (1 - x ^ 2)` (the sign was wrong), `rationalize` reads the implicit form `(2x+1)^6` with the exact reader as fast as `(2*x+1)^6`, and `simplify` writes the text of a node once per rule match.
