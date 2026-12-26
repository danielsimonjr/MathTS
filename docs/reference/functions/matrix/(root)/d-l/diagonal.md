# diagonal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/typed-operations.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/typed-operations.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
diagonal(...args: unknown[]): unknown
```

**See Also:** [`log`](log.md)
<!-- END GENERATED -->

Extract the diagonal of a matrix, or of each matrix in a stack (NumPy `linalg.diagonal`).

## Details

- `offset` is `0` for the main diagonal, positive above it, negative below it.
- For a rank-3+ array, `axis1` and `axis2` select the two axes that hold rows and columns; the defaults are the last two axes.
- An array gives an array; a dense or sparse matrix gives a matrix of its class.

## Examples

### Basic Examples

```ts
diagonal([
  [1, 2],
  [3, 4],
]); // => [1, 4]
```

### Scope

```ts
diagonal(
  [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9],
  ],
  1
); // => [2, 6]
diagonal(
  [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9],
  ],
  -1
); // => [4, 8]
```

## See Also

[`trace`](../../../functions/factories/s-t/trace.md), [`diag`](../../../functions/factories/d-h/diag.md), and [`identity`](../../../functions/factories/i-l/identity.md).
