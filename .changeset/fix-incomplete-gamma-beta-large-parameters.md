---
'@danielsimonjr/mathts-core': patch
'@danielsimonjr/mathts-functions': patch
'@danielsimonjr/mathts-statistics': patch
---

Correct the regularized incomplete gamma and beta functions, and the distribution functions on them, for large parameters. The iterations stopped at a fixed count without a sign: `gammainc(1e4, 9900)` was 0.15729 and is now 0.158651192193565.
