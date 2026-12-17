# Collection fixtures

Each file has a default export `Record<string, unknown[][]>`: a function name and a list of operand lists.
`tests/matrix-functions/shape/collections/collection-contract-1873.test.ts` loads every file of this directory.
Use a numeric table with different entries and one zero, for example `[[0, 2], [3, 1]]`.
Use a different table for a second operand, for example `[[2, 5], [1, 7]]`.
A file can export `EXPRESSION_SKIP`: the names whose expression form takes a one-based dimension.

Export `PER_OPERAND` for calls that accept a numeric collection at multiple positions. The harness substitutes each position separately and then all positions together. Domain-specific fixtures and their argument roles are in `tests/matrix-functions/shape/collections/collection-domain-2007.test.ts` and `collection-domain-operands.json`. The differences ledger identifies individual cases that diverge from the contract.
