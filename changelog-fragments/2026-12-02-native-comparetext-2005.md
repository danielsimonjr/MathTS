### Fixed

- **Native `compareText` preserves numeric matrix result families (#2005):** direct and
  expression calls now return native dense/sparse matrices for numeric comparisons; `equalText`
  retains boxed boolean results because native numeric storage cannot encode booleans.
