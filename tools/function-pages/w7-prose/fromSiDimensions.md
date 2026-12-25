Map a Dimensions record onto the length-10 unit exponent vector.

## Details

- `fromSiDimensions(dimensions)` returns the vector `Unit` stores: `[mass, length, time, current, temperature, luminosity, amount, 0, 0, 0]`.
- The record's seven fields must be finite numbers; a missing or non-finite value throws a `TypeError` naming the field.
- Angle, bit and solid angle are zero: the record has no place for them, so a vector holding those dimensions is the `toSiDimensions` direction.

## Options

- None.

## Examples

### Basic Examples

```ts
fromSiDimensions(dim({ length: 1, time: -2 })); // => [0, 1, -2, 0, 0, 0, 0, 0, 0, 0]
```

## See Also

[`toSiDimensions`](toSiDimensions.md) maps the vector back onto the record, and [`dim`](dim.md) builds the record.
