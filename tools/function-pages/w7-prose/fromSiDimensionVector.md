Map the 7-component SI dimension tuple onto the length-10 unit vector.

## Details

- `fromSiDimensionVector(vector)` accepts the BIPM base-quantity tuple `[L, M, T, I, Θ, N, J]` — each component a `number` or a `Fraction` — and returns the length-10 vector `Unit` stores, with angle, bit and solid angle zero.
- Fractions are converted with `Fraction.toNumber` for the `number[]` storage of `Unit.dimensions`.
- A component other than a finite `number` or `Fraction` throws a `TypeError` naming its index; a tuple of the wrong length throws.

## Options

- None.

## Examples

### Basic Examples

```ts
fromSiDimensionVector([1, 1, -2, 0, 0, 0, 0]); // => [1, 1, -2, 0, 0, 0, 0, 0, 0, 0]
```

### Exact Exponents

```ts
fromSiDimensionVector([1, new Fraction(1n), new Fraction(-2n), 0, 0, 0, 0]); // => [1, 1, -2, 0, 0, 0, 0, 0, 0, 0]
```

## See Also

[`toSiDimensionVector`](toSiDimensionVector.md) maps the 10-vector back onto the 7-tuple, and [`fromSiDimensions`](fromSiDimensions.md) starts from the `Dimensions` record instead.
