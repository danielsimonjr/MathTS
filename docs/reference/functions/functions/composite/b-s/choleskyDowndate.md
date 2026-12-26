# choleskyDowndate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/composite/linalg-extra2.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/composite/linalg-extra2.ts)

**Surfaces:** functions export

**Usage**

```ts
choleskyDowndate(LInput: NativeMatrixInput<number[][]>, x: Vec): number[][]
```

**See Also:** [`choleskyUpdate`](choleskyUpdate.md) · [`fractionalMatrixPower`](fractionalMatrixPower.md) · [`signm`](signm.md) · [`subspaceAngles`](subspaceAngles.md)
<!-- END GENERATED -->

Cholesky factor of `L Lᵀ − x xᵀ`, given the lower-triangular factor `L`.

## Details

- Returns the new lower-triangular factor after a rank-1 downdate.
- Throws a `RangeError` when the downdated matrix is not positive definite.

## Examples

### Basic Examples

```ts
choleskyDowndate(
  [
    [2, 0],
    [1, 1],
  ],
  [1, 0]
); // => [[1.7320508075688772, 0], [1.1547005383792517, 0.8164965809277259]]
```

## See Also

[`choleskyUpdate`](choleskyUpdate.md), [`cholesky`](../../../matrix/bridge/c/cholesky.md), and [`fractionalMatrixPower`](fractionalMatrixPower.md).
