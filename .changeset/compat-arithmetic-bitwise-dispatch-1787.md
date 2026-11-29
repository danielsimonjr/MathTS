---
'@danielsimonjr/mathts-compat': patch
'@danielsimonjr/mathts-functions': patch
---

compat: the arithmetic and bitwise functions of an instance dispatch as in mathjs 15.3.0 (#1787). They are built from the mathjs factories with the classes of the instance and the signature tables of mathjs, so every operand combination returns the value and the type, or throws the error, that mathjs does. Dispatch errors list the expected types in the mathjs order, name the `identifier` type and carry the typed-function `data`. BigNumber results keep their last digits on an instance with a config, and the Complex class has the complex.js arithmetic.

functions: the error of a failed map callback starts with "Function map" instead of "AnyFunction map".
