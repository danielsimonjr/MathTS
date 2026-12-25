# matrixLog

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/matrix-ops/power-log.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/matrix-ops/power-log.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
matrixLog(AInput: NativeMatrixInput<number[][]>): number[][]
```

**See Also:** [`matrixPower`](matrixPower.md)
<!-- END GENERATED -->

Matrix logarithm over plain arrays.

## Details

- `A` — Square coordinate matrix.

## Examples

### Basic Examples

```ts
matrixLog([
  [1, 1],
  [0, 1],
]); // => [[0, 1], [0, 0]]
```

## See Also

[`matrixLogm`](matrixLogm.md) keeps the matrix class.
