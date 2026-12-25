# number

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/conversions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/conversions.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
number(x?: number | string | boolean | bigint | null | CoreBigNumber | CoreFraction): number
number(x: unknown, valuelessUnit: string): number
number(x: readonly unknown[]): number[]
number(x: unknown, valuelessUnit?: string): unknown
```

**See Also:** [`bigint`](../a-c/bigint.md) · [`bignumber`](../a-c/bignumber.md) · [`boolean`](../a-c/boolean.md) · [`complex`](../a-c/complex.md) · [`fraction`](../d-h/fraction.md) · [`matrix`](matrix.md) · [`sparse`](../s-t/sparse.md) · [`string`](../s-t/string.md)
<!-- END GENERATED -->

Convert a value to a plain `number`.

## Details

- The string reader accepts decimal text, `'NaN'`, and the radix literals with the fraction and sizing extensions, so `number('0x10')` is `16` and malformed text throws a `SyntaxError`.
- A `BigNumber` rounds into a double through `toNumber()`, a `bigint` through `Number()`, a `Fraction` through its value, `null` is `0`, and an array or matrix converts element-wise.
- With a `Unit` the result keeps the unit: `number(unit(5, 'km'), 'm')` reads as `5000`.

## Examples

### Basic Examples

```ts
number(4.5); // => 4.5
number('0x10'); // => 16
number(bignumber('4.5')); // => 4.5
number(unit(5, 'km'), 'm'); // => 5000
```

## See Also

[`numeric`](numeric.md) picks the output type by name, and [`bignumber`](../a-c/bignumber.md) and [`fraction`](../d-h/fraction.md) keep extra precision.
