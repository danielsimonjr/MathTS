# cumsum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/aliases.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/aliases.ts)

**Surfaces:** functions export · expression scope

**Usage** (registered argument types)

```text
cumsum(Array)
cumsum(Matrix)
cumsum(Array, number)
cumsum(Array, BigNumber)
cumsum(Matrix, number)
cumsum(Matrix, BigNumber)
cumsum(...any)
cumsum(Array, Object)
cumsum(Matrix, Object)
cumsum(Array, number, Object)
cumsum(Array, BigNumber, Object)
cumsum(Matrix, number, Object)
cumsum(Matrix, BigNumber, Object)
```

**See Also:** [`ctranspose`](ctranspose.md)
<!-- END GENERATED -->

Cumulative sum of the elements of an array or matrix.

## Details

- A matrix accumulates along dimension 0 by default (every column carries its running total downward); a trailing dimension argument switches the axis, so `cumsum(a, 1)` accumulates along each row.
- An array input returns an array, a matrix input returns a matrix of the same storage.

## Examples

### Basic Examples

```ts
cumsum([
  [1, 2],
  [3, 4],
]); // => [[1,2],[4,6]]
cumsum(
  [
    [1, 2],
    [3, 4],
  ],
  1
); // => [[1,3],[3,7]]
cumsum([1, 2, 3]); // => [1,3,6]
```

## See Also

[`mapSlices`](../m-r/mapSlices.md) applies a reduction along one dimension of a matrix, and [`diff`](../d-h/diff.md) returns the differences the cumulative sum undoes.
