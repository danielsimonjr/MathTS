---
'@danielsimonjr/mathts-compat': patch
---

Match mathjs 15.3.0 by returning Complex coefficients from compat `zpk2tf` when its roots are BigNumbers; native MathTS `zpk2tf` keeps its exact BigNumber coefficient contract.
