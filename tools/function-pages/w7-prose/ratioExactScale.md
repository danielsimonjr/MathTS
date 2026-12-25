An exact scale from a ratio of integers.

## Details

- `ratioExactScale(num, den?)` builds the scale `num / den` with `bigint` arithmetic; the second argument defaults to `1`.
- The fraction is reduced to lowest terms with a positive denominator, so two calls spelling the same value give equal scales.
- The ratio carries no irrational factor; combine it with [`namedIrrationalScale`](namedIrrationalScale.md) to attach one.

## Options

- None.

## Examples

### Basic Examples

```ts
formatExactScale(ratioExactScale(22, 7)); // => '22/7'
formatExactScale(ratioExactScale(5)); // => '5'
```

## See Also

[`decimalExactScale`](decimalExactScale.md) reads a decimal literal instead, and [`exactScalesEqual`](exactScalesEqual.md) compares the results.
