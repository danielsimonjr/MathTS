# Collection fixtures

Each file has a default export `Record<string, unknown[][]>`: a function name and a list of operand lists.
`tests/collection-contract-1873.test.ts` loads every file of this directory.
Use a numeric table with different entries and one zero, for example `[[0, 2], [3, 1]]`.
Use a different table for a second operand, for example `[[2, 5], [1, 7]]`.
A file can export `EXPRESSION_SKIP`: the names whose expression form takes a one-based dimension.
