---
'@danielsimonjr/mathts-functions': patch
---

Add a second outward rounding margin to interval exp, log and nonzero integer powers. Evaluate negative powers directly so an underflowing intermediate does not cause a false division-by-zero error.
