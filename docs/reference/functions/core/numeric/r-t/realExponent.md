# realExponent

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/precision.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/precision.ts)

**Surfaces:** functions export

**Usage**

```ts
realExponent(x: PrecisionScalar, base?: number): number
```

**See Also:** [`accuracy`](../a-p/accuracy.md) · [`chop`](../a-p/chop.md) · [`digits`](../a-p/digits.md) · [`inexactNumberQ`](../a-p/inexactNumberQ.md) · [`numeratorDenominator`](../a-p/numeratorDenominator.md) · [`precision`](../a-p/precision.md) · [`realValuedNumberQ`](realValuedNumberQ.md) · [`setAccuracy`](setAccuracy.md)
<!-- END GENERATED -->

Compute the real-valued exponent `log_base(|x|)` without rounding or flooring (Wolfram `RealExponent` parity).

## Details

- Returns exact boundary values: `0` when `|x| == 1`, `-Infinity` when `x == 0`, `Infinity` for an infinite value, and `NaN` for `NaN`.
- Supported types are `number`, `bigint`, `Fraction`, `BigNumber` and `Complex`, with magnitude taken from `abs(x)`. An unsupported type or a non-number `base` throws `TypeError`.
- Arbitrarily large `bigint`, `Fraction` and `BigNumber` values are handled without overflowing a double. A power-of-two `bigint` returns an exact integer for `base = 2`.
- `base` must be finite, positive and not `1` (default `10`), else `RangeError`.

## Examples

### Basic Examples

```ts
realExponent(0.5); // => -0.3010299956639812
realExponent(-200); // => 2.3010299956639813
realExponent(1024n, 2); // => 10
```

### Scope

```ts
realExponent(new Complex(3, 4), 10); // => 0.6989700043360189
```

### Properties & Relations

```ts
realExponent(0); // => -Infinity
realExponent(1); // => 0
```

## See Also

`numeratorDenominator`, `accuracy`, and `precision`.
