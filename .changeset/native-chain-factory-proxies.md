---
'@danielsimonjr/mathts-functions': patch
---

functions: `chain(x)` has a method for every function on the factory scope. The `Chain` class was built before most factories were registered, so `chain(5).subtract(2)`, `.divide`, `.mean`, `.zeta` and `.simplify` were not chain methods. The first chain now adds a lazy proxy for each factory-scope function it lacks; the methods it had keep their behaviour.
