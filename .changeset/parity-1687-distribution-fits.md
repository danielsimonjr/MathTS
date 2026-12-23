---
'@danielsimonjr/mathts-statistics': minor
'@danielsimonjr/mathts-functions': minor
---

Add the MATLAB fit and likelihood functions (#1687): `normfit`, `lognfit`, `exponentialFit`, `gamfit`, `betafit`, `binofit`, `evfit`, `gevfit`, `gpfit`, `nbinfit`, `poissfit`, `raylfit`, `unifit` and `wblfit` with confidence limits; `normlike`, `lognlike`, `explike`, `gamlike`, `betalike`, `evlike`, `gevlike`, `gplike` and `wbllike` with the inverse of the observed information; `paramci` with exact, Wald and likelihood-ratio limits; `bootci`; and `copulafit`. `fitDistribution` gets the families `gev`, `gpd` and `extremeValue`, and the `rate` of a gamma fit. `fitdist` uses exact derivatives, and throws a `RangeError` for data whose likelihood has no maximum.
