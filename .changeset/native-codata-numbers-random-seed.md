---
'@danielsimonjr/mathts-functions': minor
---

The dimensionless CODATA constants (`fineStructure`, `sackurTetrode`, `weakMixingAngle`) are plain numbers, so arithmetic and expressions accept them; their uncertainty is on the new `codataUncertainty(name)` (`fineStructure.unc` is removed). Expression constants follow `number: 'BigNumber'`. `config({ randomSeed })` and `runWithConfig({ randomSeed }, fn)` seed `random`, `randomInt` and `pickRandom`.
