# fractionalMatrixPower

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/composite/linalg-extra2.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/composite/linalg-extra2.ts)

**Surfaces:** functions export

**Usage**

```ts
fractionalMatrixPower(AInput: NativeMatrixInput<number[][]>, t: number): number[][]
```

**See Also:** [`choleskyDowndate`](choleskyDowndate.md) · [`choleskyUpdate`](choleskyUpdate.md) · [`signm`](signm.md) · [`subspaceAngles`](subspaceAngles.md)
<!-- END GENERATED -->

Fractional matrix power `A^t = expm(t · logm(A))` for a matrix with a principal logarithm.

## Details

- For integer `t`, the algorithm uses repeated squaring and takes the inverse for negative powers. Floating-point rounding still applies.
- A non-integer `t` uses `expm(t · logm(A))`.
- Throws a `RangeError` when an integer power needs the inverse of a singular matrix.

## Examples

### Basic Examples

```ts
fractionalMatrixPower(
  [
    [1, 1],
    [0, 1],
  ],
  2
); // => [[1, 2], [0, 1]]
```

### Scope

```ts
fractionalMatrixPower(
  [
    [4, 0],
    [0, 9],
  ],
  0.5
); // => [[2, 0], [0, 3]]
```

## See Also

[`signm`](signm.md), [`choleskyUpdate`](choleskyUpdate.md), and [`matrixSqrtm`](../../typed/m-1/matrixSqrtm.md).
