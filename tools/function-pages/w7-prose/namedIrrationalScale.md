One named irrational as a scale.

## Details

- `namedIrrationalScale(name)` returns the scale whose only factor is `name` — `namedIrrationalScale('pi')` is the scale π, with `num = den = 1` and the irrational map `{ pi: 1 }`.
- The names are the two entries of the registry `NAMED_IRRATIONALS`: `pi` and `ln2`, each carried as a decimal truncated to 120 places, so the rounding of a scale happens once, at the end.
- The values are taken as algebraically independent over the rationals, so scales with different irrational powers never compare equal or add.

## Options

- None.

## Examples

### Basic Examples

```ts
formatExactScale(namedIrrationalScale('pi')); // => '1*pi'
formatExactScale(namedIrrationalScale('ln2')); // => '1*ln2'
```

## See Also

[`irrationalPower`](irrationalPower.md) reads the exponent back, and [`exactScaleToNumber`](exactScaleToNumber.md) rounds the scale to one double.
