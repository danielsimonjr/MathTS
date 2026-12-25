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
`origin/main` eight times across the nine lanes that landed on main (core, functions
(statistics), gpu, matrix, autograd, plot, wasm (assembly), parallel-worker and parallel;
`8c770defe`, `c7497ee06`,
`fe057c0a1`, `d8acc34fa`, `fcf714d29`, `849be35fd`, `c7b1a97d0`, `1e0796edd`,
`104e003d0`, the last merge catching up the two parallel commits): each merge kept both lanes' generator rules, pages
and allowlist entries, the final merge reconciles the package-root pair set (five
expression pairs beside the four matrix pairs, the five assembly pairs, the four
parallel pairs, the three plot
pairs and `autograd/(root)`), reconciles the outside-length pin at
6,278 (6,172 + the 32 expression pages + the 74 parallel pages), de-duplicates nothing in the merged layout allowlist (the
union already held one entry per key; the stale `d-r` entry dropped in the follow-up
allowlist commit after the scalar-tree bucket rename made it single-path), and every merge kept every parent's
`reference/functions/` detail link in the regenerated API index (11 scalar-tree links sit
at the moved `d-s` paths with their hand-written prose intact). bun.lock stays at blob
`57f50cd93847030113214cf4a04418e160e25894`.
