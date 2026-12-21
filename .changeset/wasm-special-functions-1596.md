---
'@danielsimonjr/mathts-wasm': patch
---

Include the special-function kernel fixes from #2899 in the published WASM package (#1596). The Airy series uses double-double arithmetic from `lgamma`, and the Carlson elliptic integrals iterate to full double precision.
