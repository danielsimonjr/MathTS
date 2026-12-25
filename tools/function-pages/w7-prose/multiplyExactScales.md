Multiply exact scales.

## Details

- `multiplyExactScales(...factors)` multiplies the given scales exactly: the numerators and denominators multiply as integers, and the irrational powers add.
- The fraction is reduced to lowest terms with a positive denominator, so the product of `pi/180` and `180/1` is exactly the scale π again.
- The scale 1 (the empty product) is the identity: a one-argument call returns the argument, and the two-argument fast path returns the other operand when one factor is 1.

## Options

- None.

## Examples

### Basic Examples

```ts
formatExactScale(multiplyExactScales(ratioExactScale(22, 7), ratioExactScale(1, 2))); // => '11/7'
```

### Irrational Powers Cancel

```ts
formatExactScale(
  multiplyExactScales(
    divideExactScales(namedIrrationalScale('pi'), ratioExactScale(180)),
    ratioExactScale(180)
  )
); // => '1*pi'
```

## See Also

[`divideExactScales`](divideExactScales.md) is the quotient, [`addExactScales`](addExactScales.md) the sum, and [`powerExactScale`](powerExactScale.md) the integer power.
