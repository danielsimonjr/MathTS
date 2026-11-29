---
'@danielsimonjr/mathts-compat': patch
---

compat: the arithmetic and bitwise functions dispatch as in mathjs 15.3.0 (#1787), on a `create(all)` instance and as named exports. They are built from the mathjs factories with the classes of the instance and the signature tables of mathjs, so every operand combination returns the value and the type, or throws the error, that mathjs does; the named exports are the functions of the default instance, as in mathjs (`mod(8, fraction(3))` is a Fraction and `mod(true, bignumber(3))` a BigNumber, #1848). Dispatch errors of every compat function list the expected types in the mathjs order, name the `identifier` and `Chain` types and carry the typed-function `data`, at one boundary that `distance` and `intersect` now share. BigNumber results keep their last digits on an instance with a config, and the Complex class has the complex.js arithmetic.
