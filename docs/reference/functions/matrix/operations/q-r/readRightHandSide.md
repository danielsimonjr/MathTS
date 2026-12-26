# readRightHandSide

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/right-hand-side.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/right-hand-side.ts)

**Surfaces:** package root

**Usage**

```ts
readRightHandSide(name: string, b: unknown, m: number): RightHandSide
```

<!-- END GENERATED -->

Read the right-hand side `b` of a linear solve as a vector or a matrix record.

## Details

- Returns one record: `{ kind: 'vector', values }` for a 1-D array, a numeric typed array, or a one-row `DenseMatrix` that does not match the row count of `A`; otherwise `{ kind: 'matrix', rows, cols }`.
- Entries follow the implicit to-number rule (`'2.5'` and holes convert); a `BigNumber`, `Fraction` or `Complex` entry keeps its type and sets `typedEntry` to its type name.
- A jagged nested array, an entry that is neither convertible nor a typed scalar, and every non-matrix container throw a `TypeError` that names the position or the input type.
- The caller checks the length against the row count `m`; this reader is the one place that holds the vector-versus-matrix rule for both solvers that use it.

## Examples

### Basic Examples

```ts
readRightHandSide('solve', [1, 2], 2).kind; // => 'vector'
readRightHandSide('solve', [[1], [2]], 2).kind; // => 'matrix'
readRightHandSide('solve', Float64Array.of(1, 2), 2).kind; // => 'vector'
```

## See Also

[`implicitNumber`](../i-j/implicitNumber.md), [`isTypedScalar`](../i-j/isTypedScalar.md), [`densifyForSolver`](../d/densifyForSolver.md).
