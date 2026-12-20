---
'@danielsimonjr/mathts-functions': patch
---

Fix signal parity bugs (#1595): `dst` is now the orthonormal DST-II, `findPeaks` reports plateau maxima, IIR designs accept `highpass`/`lowpass` aliases and throw a TypeError for unknown `btype` names, `firls` uses closed-form band integrals, `firwinBandpass` scales the passband centre gain to 1, and `zpk2sos` accepts plain `{ re, im }` roots.
