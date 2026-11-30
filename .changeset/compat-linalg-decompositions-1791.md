---
'@danielsimonjr/mathts-compat': patch
'@danielsimonjr/mathts-functions': patch
---

**compat linear algebra matches mathjs 15.3.0 (#1791, #1843).** The compat decompositions, solvers, `det`, `inv`, `pinv`, `eigs`, `schur`, `sqrtm`, `expm`, `lyap`, `sylvester`, the products, `divide`, `multiply` and `pow` are the mathjs 15.3.0 factories ported in compat, with the results and errors of mathjs. `functions` adds two internal fields to `factory_compatBridge` (`liveConfig`, `sparseFactories`) for the compat scope; its own results do not change.
