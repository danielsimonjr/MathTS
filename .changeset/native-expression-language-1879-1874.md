---
'@danielsimonjr/mathts-expression': minor
'@danielsimonjr/mathts-functions': minor
'@danielsimonjr/mathts-core': minor
---

Function-valued parameters of expression functions, exact binary/octal/hexadecimal literals with a fraction part or a word-size suffix (one reader in core, shared by `number`, `fraction` and `bignumber`), and a bounded `kolmogorovSmirnov2Test` (#1879, #1874).

Breaking: expression method calls are default-deny (a `_` name is never callable; matrices, units, numbers, ResultSet, Arrays, typed arrays and tensors expose only the methods listed in `docs/expressions/security.md`; an Array mutator needs `{ unsafe: true }`), and `sort` / `partitionSelect` no longer reorder their argument in place.
