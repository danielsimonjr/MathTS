# matrixPower

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/matrix-ops/power-log.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/matrix-ops/power-log.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
matrixPower(AInput: NativeMatrixInput<number[][]>, p: f64): number[][]
```

**See Also:** [`matrixLog`](matrixLog.md)
<!-- END GENERATED -->

Matrix power with integer or fractional exponent.

## Details

- `A` — Square coordinate matrix.
- `p` — Binary exponentiation for non-negative integers, inverse for `-1`, inverse then power for negative integers, eigendecomposition for fractional `p`.

## Examples

### Basic Examples

```ts
matrixPower(
  [
    [1, 1],
    [0, 1],
  ],
  3
); // => [[1, 3], [0, 1]]
matrixPower(
  [
    [4, 0],
    [0, 9],
  ],
  0.5
); // => [[2, 0], [0, 3]]
```

## See Also

[`matrixExpm`](matrixExpm.md) is the continuous analogue.
