# setPrecision

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/precision.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/precision.ts)

**Surfaces:** functions export

**Usage**

```ts
setPrecision(x: PrecisionInput, p: number): PrecisionResult
```

**See Also:** [`accuracy`](../a-r/accuracy.md) · [`chop`](../a-r/chop.md) · [`digits`](../a-r/digits.md) · [`inexactNumberQ`](../a-r/inexactNumberQ.md) · [`numeratorDenominator`](../a-r/numeratorDenominator.md) · [`precision`](../a-r/precision.md) · [`realExponent`](../a-r/realExponent.md) · [`realValuedNumberQ`](../a-r/realValuedNumberQ.md)
<!-- END GENERATED -->

Return a representation of `x` with significant-digit precision set to `p` (Wolfram `SetPrecision` parity).

## Details

- `p = Infinity` exactifies real scalars into a reduced `Fraction`: the exact dyadic rational for an IEEE-754 `number`, and the exact decimal rational for a `BigNumber`.
- `p = machinePrecision` returns a double-precision `number`.
- A finite `p` in `[0, maxPrecision]` converts real scalars to a `BigNumber` rounded and padded to `ceil(p)` significant digits, with `p` recorded per value so `precision(setPrecision(x, p)) == p`; the result for `x == 0` carries `precision == 0` and `accuracy == p`.
- A `Complex` keeps float64 parts; for `p` below the machine precision both parts round to a shared decimal accuracy.
- Arrays, typed arrays and matrices transform element-wise. `p < 0`, `NaN` or a value above `maxPrecision` throws `RangeError`; a non-number throws `TypeError`.

## Examples

### Basic Examples

```ts
precision(setPrecision(7, 3)); // => 3
```

### Scope

```ts
typeof setPrecision(1.5, 6); // => "object"
precision(setPrecision(0.5, 20)); // => 20
```

### Properties and Relations

```ts
numeratorDenominator(setPrecision(0.75, 4)); // => [3n, 4n]
```

## See Also

[`setAccuracy`](setAccuracy.md), [`precision`](../a-r/precision.md), and [`digits`](../a-r/digits.md).
