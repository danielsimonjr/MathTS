# precision

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/precision.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/precision.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
precision(x: PrecisionInput): number
```

**See Also:** [`accuracy`](accuracy.md) · [`chop`](chop.md) · [`digits`](digits.md) · [`inexactNumberQ`](inexactNumberQ.md) · [`numeratorDenominator`](numeratorDenominator.md) · [`realExponent`](realExponent.md) · [`realValuedNumberQ`](realValuedNumberQ.md) · [`setAccuracy`](../s/setAccuracy.md)
<!-- END GENERATED -->

Effective number of significant decimal digits of a value (Wolfram `Precision` parity).

## Details

- Exact types (`bigint`, `Fraction`) return `Infinity`. A finite `number` returns the machine precision (`53 * log10(2)`), about `15.954589770191003`.
- A `BigNumber` without metadata reports `0` for `0` and `x.significantDigits(true)` otherwise. `setPrecision` and `setAccuracy` record the target so `precision(setPrecision(x, p)) == p` holds.
- A `Complex` without metadata reports the machine precision; `NaN` returns `NaN` and `±Infinity` returns `Infinity`.
- Arrays, typed arrays and matrices return the minimum precision over all elements (`Infinity` for an empty collection, `NaN` if any element is `NaN`).
- An unsupported type throws `TypeError`.

## Examples

### Basic Examples

```ts
precision(1.5); // => 15.954589770191003
precision(2n); // => Infinity
```

### Scope

```ts
precision([1.5, setPrecision(2.5, 6)]); // => 6
```

### Properties and Relations

```ts
precision(setPrecision(7, 3)); // => 3
```

## See Also

[`accuracy`](accuracy.md), [`setPrecision`](../s/setPrecision.md), [`digits`](digits.md), and `machinePrecision`.
