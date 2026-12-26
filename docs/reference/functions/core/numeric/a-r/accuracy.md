# accuracy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/numeric/precision.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/numeric/precision.ts)

**Surfaces:** functions export

**Usage**

```ts
accuracy(x: PrecisionInput): number
```

**See Also:** [`chop`](chop.md) · [`digits`](digits.md) · [`inexactNumberQ`](inexactNumberQ.md) · [`numeratorDenominator`](numeratorDenominator.md) · [`precision`](precision.md) · [`realExponent`](realExponent.md) · [`realValuedNumberQ`](realValuedNumberQ.md) · [`setAccuracy`](../s/setAccuracy.md)
<!-- END GENERATED -->

Effective number of digits to the right of the decimal point of a value (Wolfram `Accuracy` parity).

## Details

- Exact types (`bigint`, `Fraction`) are exact and return `Infinity`.
- A finite `number` returns `machinePrecision - log10(|x|)`. `0` returns `1022 * log10(2)` (about `307.6526555685887`), matching Wolfram `Accuracy[0.]`.
- A `BigNumber` returns the per-value accuracy metadata attached by `setAccuracy` or `setPrecision` when present, and `precision(x) - log10(|x|)` otherwise.
- Arrays, typed arrays and matrices return the minimum accuracy over all elements (`Infinity` for an empty collection, `NaN` if any element is `NaN`).
- `NaN` returns `NaN`; `±Infinity` returns `Infinity`.

## Examples

### Basic Examples

```ts
accuracy(123.456); // => 13.86307756856323
accuracy(1e-10); // => 25.954589770191003
```

### Scope

```ts
accuracy(new Complex(123.456, 0)); // => 13.86307756856323
```

### Properties and Relations

```ts
accuracy(0); // => 307.6526555685887
accuracy(setAccuracy(2.5, 4)); // => 4
```

## See Also

[`precision`](precision.md), [`setAccuracy`](../s/setAccuracy.md), [`realExponent`](realExponent.md), and `machinePrecision`.
