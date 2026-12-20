# Native collection operand audit

The declaration inventory on main 80243cb2 identified 1,436 potential collection argument positions. The public API fixture audit executed 399 calls. A declaration accepting an arbitrary value can describe an index, unit, option, or callback argument. It does not establish support for a numeric matrix at that position.

The F01–F04 and Z01 name-level exclusions have been retired. The operand fixtures exercise numeric arguments separately and together using ordinary Arrays, boxed dense and sparse matrices, and matrix-package dense and sparse matrices. A rank-one vector remains rank one in a boxed dense matrix. The other matrix constructors used here take a two-dimensional column, so the corresponding Array control uses the same shape. Direct row, column, and mapSlices axes are translated to one-based expression coordinates.

## Classification

- **Covered numeric operands.** The executable fixture table assigns actual values to numeric data positions. Arithmetic and comparison tables, sparse zeros, vector operations, factorizations and solvers have direct and expression controls. Ordinary Arrays establish the MathTS result representation for a given rank. Concrete numeric examples for matrix addition, determinant, trace, transpose and cross products use NumPy conventions. Domain-specific records and lists, including size, solution sets and polynomial coefficients, retain their documented representation.
- **Weighted sampling.** The audit covers both positional weight arguments to `pickRandom` and the uncounted draw. One nonzero weight makes the outcome deterministic. The three signatures each exercise matrix values, matrix weights, and both together through direct and expression calls in four matrix representations. A single draw is a scalar. Counted draws follow the storage of the values operand.
- **Domain arguments.** The F04 role table identifies the nineteen functions whose meaningful inputs require dedicated calls. Shape vectors, selectors, expression text, symbolic rewrite rules, target units and sparse factorizations cannot be treated as interchangeable numeric tables. Dedicated tests exercise all nineteen names, including sparse factorization, ODE integration, symbolic substitution, parser restrictions, rectangular constructors and index selectors. The size argument to reshape/resize is metadata. The third argument to partitionSelect is a comparator/order, and the second argument to eigs specifies options. The fill arguments of resize and subset are element values. Logarithm bases and rounding precision are scalar.
- **Native extensions.** The three-argument logical signatures accept a third collection in a native direct call. The ledger distinguishes direct and expression results for and/or on that signature. Multi-argument map's first collection selects its output container and sparse traversal can skip implicit zeros.
- **Confirmed differences.** The ledger records individual operand positions, storage representations and observed differences, allowing passing positions of the same function to stay under test. Result-family differences for mixed Arrays and concrete matrices are tracked in [#2005](https://github.com/danielsimonjr/MathTS/issues/2005). Mixed rank-one `zpk2tf` and `freqz` operands now pass the direct and expression checks, with reference values from SciPy. [#2013](https://github.com/danielsimonjr/MathTS/issues/2013)

NumPy and SciPy govern numerical reference values, and SymPy governs exact and symbolic values. The pinned MathJS instance identifies availability of historical signatures and rejected matrix forms. A difference from MathJS alone does not establish a mathematical defect.

## Unconstrained argument types

The MathJS-name-filtered inventory records 66 positions where the declaration is
unconstrained. The source signatures distinguish the following contracts.

| Positions                                      | Contract                                                                                                                                                                                      |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 43 `is*` predicates, and `typeOf[1]`           | Inspect the supplied value or its type and return a scalar classification.                                                                                                                    |
| `compareNatural[1–2]`, `equalScalar[1–2]`      | Compare whole collection values and return scalar results. The audit exercises both positions in Arrays and each matrix representation. The equality fixture checks matching representations. |
| `multiply[3]`                                  | Accepts a collection in the variadic multiplication chain. The audit checks scalar factors followed by a collection, including native storage, shape and values.                              |
| `chain[1]`, `format[1]`, `matrix[1]`           | Collection input to a host wrapper, a formatter or a constructor, respectively.                                                                                                               |
| `replacer[2]`, `reviver[2]`                    | Values passed to native JSON hooks.                                                                                                                                                           |
| `eigs[2]`, `format[2]`, `partitionSelect[3]`   | Options, formatting control or comparator.                                                                                                                                                    |
| `resize[3]`, `subset[4]`, `setMultiplicity[1]` | Element fill, default fill or set member, respectively.                                                                                                                                       |
| `subset[3]`                                    | Replacement data for indexed assignment. The fixture checks a collection matching the selection shape and preserves the target storage.                                                       |
| `log[2]`, `log1p[2]`                           | Scalar logarithm base.                                                                                                                                                                        |
| `help[1]`, `numeric[1]`, `simplifyConstant[1]` | Help search, scalar numeric conversion or symbolic expression, respectively.                                                                                                                  |

The direct and expression fixtures for comparison, multiplication and assignment are in
[`collection-unconstrained-1873.test.ts`](../../functions/tests/relational/collection-unconstrained-1873.test.ts).
This table classifies declaration roles. It does not count roles without
executable evidence as passing collection tests.
