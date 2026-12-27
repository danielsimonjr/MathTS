# range

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-06.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-06.ts)

**Surfaces:** functions export · expression scope

**Usage** (registered argument types)

```text
range(string)
range(string, boolean)
range(number)
range(boolean)
range(number, number)
range(number, number, number)
range(number, number, boolean)
range(number, number, number, boolean)
range(bigint, bigint)
range(bigint, number)
range(number, bigint)
range(bigint, bigint, bigint)
range(bigint, bigint, number)
range(bigint, number, bigint)
range(bigint, number, number)
range(number, bigint, bigint)
range(number, bigint, number)
range(bigint, bigint, boolean)
range(bigint, number, boolean)
range(number, bigint, boolean)
range(bigint, bigint, bigint, boolean)
range(bigint, bigint, number, boolean)
range(bigint, number, bigint, boolean)
range(bigint, number, number, boolean)
range(number, bigint, bigint, boolean)
range(number, bigint, number, boolean)
range(BigNumber, BigNumber)
range(BigNumber, BigNumber, BigNumber)
range(BigNumber, BigNumber, boolean)
range(BigNumber, BigNumber, BigNumber, boolean)
range(Fraction, Fraction)
range(Fraction, Fraction, Fraction)
range(Fraction, Fraction, boolean)
range(Fraction, Fraction, Fraction, boolean)
range(Unit, Unit, Unit)
range(Unit, Unit, Unit, boolean)
```

**See Also:** [`distance`](../d-h/distance.md) · [`dotPow`](../d-h/dotPow.md) · [`partitionSelect`](partitionSelect.md) · [`qr`](qr.md)
<!-- END GENERATED -->

Arithmetic range of numbers.

## Details

- `range(start, end)` counts from `start` **up to but excluding** `end`; `range(start, end, step)` names the stride, and `range('1:5')` parses the same range from text.
- The result is a matrix in the scalar (number) default; the values carry the step's datatype, so an integer stride gives integers.

## Examples

### Basic Examples

```ts
range(1, 5).toArray(); // => [1,2,3,4]
range(1, 2, 9).toArray(); // => [1]
range('1:5').toArray(); // => [1,2,3,4]
```

## See Also

[`reshape`](reshape.md) fits a range into a shape, and [`zeros`](../u-z/zeros.md) fills a shape without a value sequence.
