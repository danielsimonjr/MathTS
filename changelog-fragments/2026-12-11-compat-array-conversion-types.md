### Changed

- compat: `bignumber`, `bigint` and `complex` of an array now declare an array of BigNumber, bigint or Complex values instead of `unknown`, as mathjs 15.3.0 returns, so chains such as `chain([12, 13]).bignumber()` keep a collection type (Refs #2484, Refs #1855).
- compat: `bignumber`, `bigint` and `complex` of a Matrix or SparseMatrix now declare a matrix of BigNumber, bigint or Complex values, as mathjs 15.3.0 declares `Matrix` (Refs #2484, Refs #1855).
