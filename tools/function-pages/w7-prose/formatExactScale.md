Print an exact scale as text.

## Details

- `formatExactScale(s)` prints the reduced fraction — `num` alone when the denominator is 1, `num/den` otherwise — then one `*name` or `*name^k` term per irrational factor.
- The names are the registry keys `pi` and `ln2`; the output is the same shape the scale-expression parser (`readScaleExpression`) reads back.
- The text is diagnostic output, not a parse target for units: `readUnitScale` reads the unit-table expressions.

## Options

- None.

## Examples

### Basic Examples

```ts
formatExactScale(ratioExactScale(22, 7)); // => '22/7'
formatExactScale(divideExactScales(namedIrrationalScale('pi'), ratioExactScale(180))); // => '1/180*pi'
formatExactScale(namedIrrationalScale('ln2')); // => '1*ln2'
```

## See Also

[`readScaleExpression`](readScaleExpression.md) parses that shape back, and [`exactScaleToNumber`](exactScaleToNumber.md) rounds the scale to a double.
