---
'@danielsimonjr/mathts-core': minor
'@danielsimonjr/mathts-units': minor
'@danielsimonjr/mathts-expression': minor
'@danielsimonjr/mathts-functions': minor
'@danielsimonjr/mathts-arithmetic': patch
'@danielsimonjr/mathts-compat': patch
---

Mathcad worksheets: `parse(text, { worksheet: true })`, `createWorksheet` and `worksheet()`, numeric and symbolic operators, feet-inch, DMS and clock formats, CSV/PRN text and tables with units. A unit name now wins over the scipy constant of the same name in `evaluate`, `5 min` and `1 degree` are units although functions have these names, `2 dBm` is a level of 2 dBm, and compat reads these names as mathjs does (#1711).
