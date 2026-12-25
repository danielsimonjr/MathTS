The scale as a double, rounded once.

## Details

- `exactScaleToNumber(s)` folds the irrational powers into the rational through the registry digits and rounds the single resulting ratio once, ties to even.
- The rounding happens in integer base-2 arithmetic from the operands' bit lengths, so a scale is never rounded twice on the way to its double.
- Repeated calls reuse a memoized result keyed by the scale's value, bounded at 4096 entries with the oldest leaving first; the rounding step itself is also memoized per scale object.
- The rounding of the true value can differ from a double rounding of the true value only within about 1e-118 relative.

## Options

- None.

## Examples

### Basic Examples

```ts
exactScaleToNumber(ratioExactScale(22, 7)); // => 3.142857142857143
exactScaleToNumber(divideExactScales(namedIrrationalScale('pi'), ratioExactScale(180))); // => 0.017453292519943295
```

## See Also

[`formatExactScale`](formatExactScale.md) prints the scale instead, and [`multiplyExactScales`](multiplyExactScales.md) / [`divideExactScales`](divideExactScales.md) build it.
