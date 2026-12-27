# HyperHarmonicNumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/harmonic-numbers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/harmonic-numbers.ts)

**Surfaces:** functions export

**Usage**

```ts
HyperHarmonicNumber(n: number, r = 1): number
```

**See Also:** [`AlternatingFactorial`](../a-b/AlternatingFactorial.md) · [`AlternatingHarmonicNumber`](../a-b/AlternatingHarmonicNumber.md) · [`Fibonorial`](Fibonorial.md) · [`MultipleHarmonicNumber`](../m-o/MultipleHarmonicNumber.md)
<!-- END GENERATED -->

Evaluate the hyperharmonic number of a given order.

## Details

- `HyperHarmonicNumber(n, r)` generalizes the harmonic number: order 1 is `H_n`, and order `r` is the sum of the first `n` hyperharmonic numbers of order `r - 1`.
- It is evaluated through a binomial factor times an accurate sum; order 0 is defined as `1/n`.
- `n` and `r` must be non-negative integers, `n = 0` gives 0, and an allocation guard limits very large `n`.

## Examples

### Basic Examples

```ts
HyperHarmonicNumber(4, 2); // => 6.416666666666666
HyperHarmonicNumber(4); // => 2.0833333333333335
```

### Properties and Relations

```ts
HyperHarmonicNumber(0, 3); // => 0
HyperHarmonicNumber(4, 0); // => 0.25
```

## See Also

[`AlternatingHarmonicNumber`](../a-b/AlternatingHarmonicNumber.md) for alternating signs and [`MultipleHarmonicNumber`](../m-o/MultipleHarmonicNumber.md) for several exponents.
