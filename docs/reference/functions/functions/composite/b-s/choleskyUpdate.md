# choleskyUpdate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/composite/linalg-extra2.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/composite/linalg-extra2.ts)

**Surfaces:** functions export

**Usage**

```ts
choleskyUpdate(LInput: NativeMatrixInput<number[][]>, x: Vec): number[][]
```

**See Also:** [`choleskyDowndate`](choleskyDowndate.md) · [`fractionalMatrixPower`](fractionalMatrixPower.md) · [`signm`](signm.md) · [`subspaceAngles`](subspaceAngles.md)
<!-- END GENERATED -->

Cholesky factor of `L Lᵀ + x xᵀ`, given the lower-triangular factor `L`.

## Details

- Standard rank-1 update (Golub & Van Loan, Alg. 6.5.4); returns the new lower-triangular factor.
- `L` must be the lower Cholesky factor of a positive-definite matrix.

## Examples

### Basic Examples

```ts
choleskyUpdate(
  [
    [1, 0],
    [0, 1],
  ],
  [1, 0]
); // => [[1.4142135623730951, 0], [0, 1]]
```

### Properties and Relations

Downdating by the same vector recovers the original factor.

```ts
const x = [1, 0];
const updated = choleskyUpdate(
  [
    [1, 0],
    [0, 1],
  ],
  x
);
choleskyDowndate(updated, x); // => [[1, 0], [0, 1]]
```

## See Also

[`choleskyDowndate`](choleskyDowndate.md), [`cholesky`](../../../matrix/bridge/c/cholesky.md), and [`fractionalMatrixPower`](fractionalMatrixPower.md).
