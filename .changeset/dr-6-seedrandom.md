---
'@danielsimonjr/mathts-statistics': patch
---

Inline the ARC4-drop[256] seeded PRNG matching `seedrandom@3.0.5` and remove the `seedrandom` runtime dependency (DR-6, #1804). Seeded `random`, `randomInt`, `pickRandom`, and `createRng` sequences remain bit-for-bit identical; `null` seeds remain unreproducible.
