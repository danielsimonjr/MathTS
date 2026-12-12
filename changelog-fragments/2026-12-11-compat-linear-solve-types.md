### Changed

- compat: `lsolve`, `usolve` and `lusolve` of a compat instance now declare the container they return instead of `unknown`: a matrix system gives a `Matrix`, an array system an array, and a `lup` decomposition passed to `lusolve` a `Matrix`, as mathjs 15.3.0 declares and both runtimes return, so chains such as `chain(A).lsolve(b)` stay typed (Refs #2484, Refs #1855).
