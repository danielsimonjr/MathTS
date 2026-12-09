# WP3b probe (#2432 remaining reflection)

Re-probe of the rows issue #2432 left after WP3 (`c48488706`) against pinned mathjs 15.3.0 `create(all)`. Surfaces: named exports, `compat.default`, `compat.create(all)`, and mathjs. `T` is true / equal to mathjs. `F` is different.

## Before (compat dist at `c48488706`)

| Row                                                                                       | named                          | default | create(all) | mathjs |
| ----------------------------------------------------------------------------------------- | ------------------------------ | ------- | ----------- | ------ |
| `getPrototypeOf(new DenseMatrix) === DenseMatrix.prototype`                               | T                              | T       | T           | T      |
| `getPrototypeOf(new SparseMatrix) === SparseMatrix.prototype`                             | T                              | T       | T           | T      |
| `getPrototypeOf(DenseMatrix.prototype) === Matrix.prototype`                              | F                              | F       | F           | T      |
| `getPrototypeOf(SparseMatrix.prototype) === Matrix.prototype`                             | F                              | F       | F           | T      |
| Dense/Sparse prototype own names equal mathjs                                             | F                              | F       | F           | T      |
| `new A.DenseMatrix instanceof B.Matrix` (two `create(all)`)                               | T                              | —       | T           | F      |
| same for `SparseMatrix`, `matrix()`, `sparse()`                                           | T                              | —       | T           | F      |
| `new A.Complex instanceof B.Complex`                                                      | T                              | —       | T           | T      |
| `new A.Fraction instanceof B.Fraction`                                                    | T                              | —       | T           | T      |
| `new A.BigNumber instanceof B.BigNumber`                                                  | F                              | —       | F           | F      |
| `new A.Unit instanceof B.Unit`                                                            | F                              | —       | F           | F      |
| `Matrix` static own names and descriptor flags                                            | T                              | T       | T           | T      |
| BigNumber `[[Prototype]] === Function.prototype`                                          | F                              | F       | F           | T      |
| BigNumber `prototype` writable                                                            | F                              | F       | F           | T      |
| BigNumber static own names                                                                | F (`atan2` inherited, not own) | F       | F           | T      |
| Fraction static own names and `[[Prototype]]`                                             | T                              | T       | T           | T      |
| Fraction prototype own names (`numerator`, `denominator`, `multiply`, brand symbol extra) | F                              | F       | F           | T      |
| Sparse `Object.keys` of `new SparseMatrix([[1]])`                                         | T                              | T       | T           | T      |
| Unit own names omit `cycles` / `_exactSI`                                                 | T                              | T       | T           | T      |

## After

| Row                                                                    | named                | default | create(all) | mathjs               |
| ---------------------------------------------------------------------- | -------------------- | ------- | ----------- | -------------------- |
| `getPrototypeOf(DenseMatrix.prototype) === Matrix.prototype`           | T                    | T       | T           | T                    |
| `getPrototypeOf(SparseMatrix.prototype) === Matrix.prototype`          | T                    | T       | T           | T                    |
| Dense/Sparse prototype own names                                       | T                    | T       | T           | T                    |
| Foreign `create(all)` matrix `instanceof` the other factory's `Matrix` | F                    | —       | F           | F                    |
| Same-factory `instanceof Matrix` / `DenseMatrix`                       | T                    | T       | T           | T                    |
| Complex / Fraction foreign `instanceof`                                | T                    | —       | T           | T                    |
| BigNumber / Unit foreign `instanceof`                                  | F                    | —       | F           | F                    |
| BigNumber writable `prototype` and static own names                    | T                    | T       | T           | T                    |
| BigNumber `[[Prototype]]`                                              | `Function.prototype` | same    | same        | `Function.prototype` |
| Fraction static and prototype own names                                | T                    | T       | T           | T                    |
| Fraction `[[Prototype]]` of `.prototype`                               | `Object.prototype`   | same    | same        | `Object.prototype`   |
| Named Dense/Sparse own static names and descriptor flags               | T                    | T       | T           | T                    |
| `create(all)` dense/sparse `prototype` writable                        | T                    | T       | T           | T                    |

Native MathTS matrices (no compat wrapper brand) remain `instanceof` the named `Matrix`. A matrix built by another compat factory does not.

## Native class surface

Native `DenseMatrix` / `SparseMatrix` (the matrix package) still own `zeros`, `fromArray`, `fromDense`, and the other factory statics. The compat named export and `create(all)` do not: their own static names, descriptor flags, and `[[Prototype]]` (`Function.prototype`) match mathjs 15.3.0. `_swapRows` and sparse `_forEachRow` are own enumerable data properties, as on mathjs. `prototype` is writable. Subclass construction still uses the published constructors. `fromNumber` remains on the native BigNumber class and is not reachable from the published Decimal constructor.
