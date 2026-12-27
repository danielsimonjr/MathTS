# AlternatingHarmonicNumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/harmonic-numbers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/harmonic-numbers.ts)

**Surfaces:** functions export

**Usage**

```ts
AlternatingHarmonicNumber(n: number, r = 1): number
```

**See Also:** [`AlternatingFactorial`](AlternatingFactorial.md) · [`Fibonorial`](../f-h/Fibonorial.md) · [`HyperHarmonicNumber`](../f-h/HyperHarmonicNumber.md) · [`MultipleHarmonicNumber`](../m-o/MultipleHarmonicNumber.md)
<!-- END GENERATED -->

Evaluate the alternating harmonic number of order r.

## Details

- `AlternatingHarmonicNumber(n, r)` is `1 - 1/2^r + 1/3^r - ... ± 1/n^r`; the order defaults to 1.
- The terms are summed with an accurate summation method, and `n` is a non-negative integer.
- `n = Infinity` is accepted only for order 1, where the value is `ln(2)`; an invalid order throws `TypeError` or `RangeError`.

## Examples

### Basic Examples

```ts
AlternatingHarmonicNumber(4); // => 0.5833333333333333
AlternatingHarmonicNumber(4, 2); // => 0.7986111111111112
```

### Properties and Relations

```ts
AlternatingHarmonicNumber(Infinity) === Math.LN2; // => true
AlternatingHarmonicNumber(0); // => 0
```

## See Also

[`HyperHarmonicNumber`](../f-h/HyperHarmonicNumber.md) for positive harmonic sums and [`harmonicNumber`](../../typed/h-1/harmonicNumber.md), when present, for the ordinary harmonic number.
