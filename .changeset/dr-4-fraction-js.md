---
'@danielsimonjr/mathts-functions': patch
'@danielsimonjr/mathts-compat': patch
---

Remove the `fraction.js` runtime dependency from `@danielsimonjr/mathts-functions` by using an internal self-contained fraction parser (`parseFractionInput`), and move `fraction.js` to `@danielsimonjr/mathts-compat` `devDependencies` where `tsdown` bundles it for mathjs 15.3.0 parity (DR-4, Refs #1804).
