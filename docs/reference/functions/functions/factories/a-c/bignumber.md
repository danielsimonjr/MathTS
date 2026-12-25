# bignumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/conversions.ts)

**Surfaces:** functions export

**Usage**

```ts
bignumber(x?: number | string | bigint | boolean | null | CoreBigNumber | CoreFraction): CoreBigNumber
bignumber(value: DenseMatrix | SparseMatrix | BridgeMatrix): BridgeMatrix
bignumber(x: object): unknown
```

**See Also:** [`bigint`](bigint.md) · [`boolean`](boolean.md) · [`complex`](complex.md) · [`fraction`](../d-h/fraction.md) · [`matrix`](../m-r/matrix.md) · [`number`](../m-r/number.md) · [`sparse`](../s-t/sparse.md) · [`string`](../s-t/string.md)

<!-- END GENERATED -->

Convert a value to an arbitrary-precision `BigNumber`.

## Details

- A `number` converts through its shortest decimal text, a `string` and a `bigint` convert their exact text, and `null` or no argument gives `0`.
- A `Fraction` converts through its numerator and denominator, so a repeating decimal keeps the value the fraction represents even where the double has drifted.
- A `Unit` converts its numeric value into a `BigNumber` and keeps the unit; an array or a matrix converts element by element and returns the same container.

## Examples

### Basic Examples

```ts
bignumber(4.5).toString(); // => "4.5"
bignumber(null).toString(); // => "0"
bignumber(fraction(7, 2)).toString(); // => "3.5"
bignumber([1, 2]).map((b) => b.toString()); // => ["1", "2"]
```

## See Also

[`bigint`](bigint.md), [`fraction`](../d-h/fraction.md) and [`number`](../m-r/number.md) are the numeric conversions of this folder.
