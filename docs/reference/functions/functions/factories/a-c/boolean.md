# boolean

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/conversions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
boolean(x: DenseMatrix | SparseMatrix | BridgeMatrix): BridgeMatrix
boolean(x: readonly (readonly (readonly unknown[])[])[]): boolean[][][]
boolean(x: readonly (readonly unknown[])[]): boolean[][]
boolean(x: readonly unknown[]): boolean[]
boolean(x?: unknown): boolean
boolean(x?: unknown): unknown
```

**See Also:** [`bigint`](bigint.md) · [`bignumber`](bignumber.md) · [`complex`](complex.md) · [`fraction`](../d-h/fraction.md) · [`matrix`](../m-r/matrix.md) · [`number`](../m-r/number.md) · [`sparse`](../s-t/sparse.md) · [`string`](../s-t/string.md)

<!-- END GENERATED -->

Convert a value to a boolean.

## Details

- A number, `BigNumber`, `Fraction` or `bigint` is `true` when it is not zero; `0` of either type and no argument give `false`.
- A string reads `'true'` and `'false'` case-insensitive; any other text is parsed as a number, so `'TRUE'` is `true`, `''` is `false`, and `'junk'` throws `Cannot convert "junk" to a boolean`.
- `null` and `undefined` give `false`.
- An array or a matrix converts element by element and returns the same container shape with booleans.

## Examples

### Basic Examples

```ts
boolean(0); // => false
boolean([0, 2]); // => [false, true]
boolean('false'); // => false
boolean('TRUE'); // => true
boolean(); // => false
```

## See Also

[`bigint`](bigint.md), [`bignumber`](bignumber.md) and [`number`](../m-r/number.md) are the numeric conversions of this folder.
