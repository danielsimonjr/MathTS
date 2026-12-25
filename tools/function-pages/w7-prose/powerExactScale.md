Raise an exact scale to an integer power.

## Details

- `powerExactScale(a, n)` computes `a^n` exactly for an integer `n`: the numerator and denominator take the power, and the irrational powers scale by `n`.
- A fractional `n` has no exact form and throws a `RangeError`.
- A negative `n` is the reciprocal (`1/a^|n|`), so `1/16` is an exact scale of `4^-2`.

## Options

- None.

## Examples

### Basic Examples

```ts
formatExactScale(powerExactScale(ratioExactScale(2), 3)); // => '8'
formatExactScale(powerExactScale(ratioExactScale(4), -2)); // => '1/16'
```

### Irrational Powers

```ts
formatExactScale(powerExactScale(namedIrrationalScale('pi'), 2)); // => '1*pi^2'
```

## See Also

[`multiplyExactScales`](multiplyExactScales.md) is the repeated form, and [`unitPrefixExactScale`](unitPrefixExactScale.md) reads its prefix factors through this function.
