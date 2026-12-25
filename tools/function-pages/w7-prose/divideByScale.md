Divide a sequence by an exact power-of-2 scale.

## Details

- `divideByScale(xs, scale)` returns a new plain array holding each element of `xs` divided by `scale`.
- The division by a power of 2 from `powerOfTwoScaleOf` is exact: it changes only the exponent, so no digit of any element is lost.
- `xs` is not changed; the result is a plain array even for a typed-array input.

## Options

- None.

## Examples

### Basic Examples

```ts
divideByScale([4, 8], 4); // => [1, 2]
```

## See Also

`powerOfTwoScaleOf` picks the scale, and `powerOfTwoBelow` is its single-number form.
