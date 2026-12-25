# toSiDimensionVector

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/si-dimension-vector.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/si-dimension-vector.ts)

**Surfaces:** package root

**Usage**

```ts
toSiDimensionVector(vector: readonly number[], options?: SiDimensionOptions): SiDimensionVector
```

**See Also:** [`fromSiDimensionVector`](../a-f/fromSiDimensionVector.md) · [`fromSiDimensions`](../a-f/fromSiDimensions.md) · [`toSiDimensions`](toSiDimensions.md)
<!-- END GENERATED -->

Map the length-10 vector onto the exact SI 7-tuple.

## Details

- `toSiDimensionVector(vector)` converts the length-10 `Unit` exponent vector into the BIPM base-quantity tuple `[L, M, T, I, Θ, N, J]`, every component an exact `Fraction`.
- Integer components become integer fractions; non-integer components become `Fraction.fromNumber` values — the last continued-fraction convergent with a denominator at or below `1000000n`.
- A component whose simplest denominator exceeds that cap holds the last in-cap convergent; NaN and Infinity throw like `Fraction.fromNumber`, and `-0` normalizes to `0/1`.
- Angle, bit and solid angle follow the rule of `toSiDimensions`, including the `ignoreExtra` option.

## Options

- **ignoreExtra**
  - Default: `false`.
  - Drop nonzero angle, bit and solid-angle exponents instead of throwing.

## Examples

### Basic Examples

```ts
toSiDimensionVector(fromSiDimensions(dim({ length: 1, time: -2 })))[2].toNumber(); // => -2
```

### Fractional Exponents

```ts
toSiDimensionVector([0, 0, 0.5, 0, 0, 0, 0, 0, 0, 0])[2].equals(new Fraction(1n, 2n)); // => true
```

## See Also

[`fromSiDimensionVector`](../a-f/fromSiDimensionVector.md) maps the 7-tuple back, and [`toSiDimensions`](toSiDimensions.md) reads the same vector into the plain record.
