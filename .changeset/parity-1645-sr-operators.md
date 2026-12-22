---
'@danielsimonjr/mathts-core': minor
'@danielsimonjr/mathts-expression': minor
'@danielsimonjr/mathts-functions': minor
---

Unify the scalar operator registry (`SCALAR_OPERATORS`, `getScalarOperator`, `getScalarUnaryOperator`, `getScalarBinaryOperator`, `hasScalarUnaryOperator`, `hasScalarBinaryOperator`), add `cube`/`erf`/`erfc`/`gamma` rules to `DUAL_UNARY_RULES`, and add 20 smooth/safe unary operators (`inv`, `square`, `cube`, `cbrt`, `neg`, `asin`, `acos`, `asinh`, `acosh`, `atanh`, `erf`, `erfc`, `gamma`, `log1p`, `sqrt_abs`, `log_abs`, `log2_abs`, `log10_abs`, `log1p_abs`, `acosh_abs`) plus binary `pow_abs` for symbolic regression (#1645).
