# bigint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/conversions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bigint(x: DenseMatrix | SparseMatrix | BridgeMatrix): BigintMatrix
bigint(x?: number | string | boolean | bigint | null | CoreBigNumber | CoreFraction): bigint
bigint(x: readonly unknown[]): BigintArray
bigint(x: unknown): unknown
bigint(x?: unknown): unknown
```

**See Also:** [`bignumber`](bignumber.md) · [`boolean`](boolean.md) · [`complex`](complex.md) · [`fraction`](../d-h/fraction.md) · [`matrix`](../m-r/matrix.md) · [`number`](../m-r/number.md) · [`sparse`](../s-t/sparse.md) · [`string`](../s-t/string.md)

<!-- END GENERATED -->

Convert a value to a `bigint`.

## Details

- A non-integer number rounds to the nearest integer, **half away from zero**: `bigint(4.5)` is `5n` and `bigint(3.5)` is `4n`, and a negative input mirrors the rule.
- A `Fraction` and a `BigNumber` convert exactly through their numerator and denominator, so no float step hides a value; a string and a boolean go through the number rules (`bigint('123')` is `123n`, `bigint(true)` is `1n`).
- No argument and `null` give `0n`.
- An array or a matrix converts element by element and keeps the container: an array stays an array of bigints, a matrix returns a matrix whose entries are bigints.

## Examples

### Basic Examples

```ts
bigint(4.5).toString(); // => "5"
bigint(3.5).toString(); // => "4"
bigint('123').toString(); // => "123"
bigint(null).toString(); // => "0"
bigint(fraction(7, 2)).toString(); // => "4"
```

## See Also

[`bignumber`](bignumber.md), [`number`](../m-r/number.md) and [`fraction`](../d-h/fraction.md) are the other conversions of this folder.
