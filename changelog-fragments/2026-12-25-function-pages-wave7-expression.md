---
'@danielsimonjr/mathts-expression': minor
---

Wave 7 of the function reference (#3020): added the 32 hand-written pages for the public
function and type-guard names of `@danielsimonjr/mathts-expression` whose only surface is the
package root (`expression/compiler`, `expression/evaluator`, `expression/node`,
`expression/scalar-tree` package-root names and `expression/worksheet`), with the
package-root paging rule in the page generator, the duplicate-name rule that skips a name
another package's functions-export page already documents, the unit tests for both, the
page layout allowlist entries, and the regenerated public API index. The lane merged
`origin/main` five times as the core, functions (statistics), gpu, matrix and autograd
lanes landed (`8c770defe`, `c7497ee06`, `fe057c0a1`, `d8acc34fa`, `fcf714d29`); each merge
kept both lanes' generator rules, pages and allowlist entries, the final merge reconciles
the package-root pair set (five expression pairs beside the four matrix pairs and
`autograd/(root)`) and the per-category count pins (`matrix/(root)` 43, `matrix/backends`
14 and the 5,895 outside-length pin), and every merge kept every parent's
`reference/functions/` detail link in the regenerated API index.
