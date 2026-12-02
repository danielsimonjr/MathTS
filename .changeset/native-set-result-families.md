---
'@danielsimonjr/mathts-functions': minor
---

Numeric set operations now return the first matrix operand's matrix-package class when it is native dense or sparse. Read dimensions from `rows` and `cols` and values from `toArray()`. Flat multisets use one column and Cartesian pairs use two. Results containing non-number entries retain boxed storage.
