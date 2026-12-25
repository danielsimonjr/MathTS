# setAccuracy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/precision.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/precision.ts)

**Surfaces:** functions export

**Usage**

```ts
setAccuracy(x: PrecisionInput, a: number): PrecisionResult
```

**See Also:** [`accuracy`](../a-p/accuracy.md) · [`chop`](../a-p/chop.md) · [`digits`](../a-p/digits.md) · [`inexactNumberQ`](../a-p/inexactNumberQ.md) · [`numeratorDenominator`](../a-p/numeratorDenominator.md) · [`precision`](../a-p/precision.md) · [`realExponent`](realExponent.md) · [`realValuedNumberQ`](realValuedNumberQ.md)
<!-- END GENERATED -->

Return a representation of `x` with decimal-place accuracy set to `a` (Wolfram `SetAccuracy` parity).

## Details

- `a = Infinity` exactifies real scalars into a reduced `Fraction` (same result as `setPrecision(x, Infinity)`).
- A finite `a` converts real scalars to a `BigNumber` rounded to `ceil(a)` decimal places, with the accuracy `a` recorded so `accuracy(setAccuracy(x, a)) == a`.
- When `a + log10(|x|) <= 0`, the result is a `BigNumber` zero carrying `accuracy == a` and `precision == 0`, matching Wolfram `SetAccuracy`.
- A `Complex` is rounded in both parts after conversion; results above the machine precision keep their float64 parts unchanged.
- Arrays, typed arrays and matrices transform element-wise. `a` outside `[-maxPrecision, maxPrecision]`, `-Infinity` or `NaN` throws `RangeError`; a non-number throws `TypeError`.

## Examples

### Basic Examples

```ts
accuracy(setAccuracy(2.5, 4)); // => 4
```

### Scope

```ts
String(setAccuracy(123.456, 1)); // => "123.5"
```

### Possible Issues

- A requested accuracy coarser than the magnitude of `x` returns `0`: `setAccuracy(0.001, -1)` returns a zero whose `precision` is `0`.

## See Also

`setPrecision`, `accuracy`, and `digits`.
