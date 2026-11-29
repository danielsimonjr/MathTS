---
'@danielsimonjr/mathts-compat': patch
'@danielsimonjr/mathts-functions': minor
---

`rationalize` finishes the mathjs "really complex expression" case (#1794): `simplifyCore` visited the first operand of every sum and product twice, which cost 2^depth on a chain. The detailed form of `rationalize` now keeps the trailing zero coefficients of cancelled leading powers on the exact-reader path too (`[1, 3, 3, 0]` for `(x+1)^3 - x^3`), as the rule engine path and mathjs 15.3.0 do.
