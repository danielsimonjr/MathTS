Whether a scale is a plain rational.

## Details

- `isRationalScale(s)` is `true` exactly when `s` carries no irrational factor — its `irrationals` map is empty.
- A product such as `pi/180` is not rational; a decimal literal, a ratio and every built-in unit scale that never cites π or ln 2 are.
- The test is exact: it reads the reduced fraction's power map, not a rounded double.

## Options

- None.

## Examples

### Basic Examples

```ts
isRationalScale(ratioExactScale(22, 7)); // => true
isRationalScale(divideExactScales(namedIrrationalScale('pi'), ratioExactScale(180))); // => false
```

## See Also

[`irrationalPower`](irrationalPower.md) reads a single exponent, and [`namedIrrationalScale`](namedIrrationalScale.md) builds the scales this test rejects.
