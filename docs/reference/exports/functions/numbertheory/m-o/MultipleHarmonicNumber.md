# MultipleHarmonicNumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/harmonic-numbers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/harmonic-numbers.ts)

**Surfaces:** functions export

**Usage**

```ts
MultipleHarmonicNumber(n: number, s: readonly number[]): number
```

**See Also:** [`AlternatingFactorial`](../a-b/AlternatingFactorial.md) · [`AlternatingHarmonicNumber`](../a-b/AlternatingHarmonicNumber.md) · [`Fibonorial`](../f-h/Fibonorial.md) · [`HyperHarmonicNumber`](../f-h/HyperHarmonicNumber.md)
<!-- END GENERATED -->

Evaluate a multiple harmonic number over a list of exponents.

## Details

- `MultipleHarmonicNumber(n, s)` sums `1/(k1^s1 · k2^s2 · ...)` over `n >= k1 > k2 > ... >= 1`.
- The length of `s` is the depth; an empty exponent list gives 1, and one exponent gives an ordinary harmonic number of that order.
- `n` must be a non-negative integer and every exponent must be a finite real order; an allocation guard scales with `n` times the depth.

## Examples

### Basic Examples

```ts
MultipleHarmonicNumber(3, [1, 1]); // => 1
MultipleHarmonicNumber(4, [1]); // => 2.0833333333333335
```

### Properties and Relations

```ts
MultipleHarmonicNumber(3, []); // => 1
MultipleHarmonicNumber(200000, [2, 1]); // => 1.201987986884083
```

## See Also

[`HyperHarmonicNumber`](../f-h/HyperHarmonicNumber.md) for one exponent with nested sums and [`AlternatingHarmonicNumber`](../a-b/AlternatingHarmonicNumber.md) for alternating signs.
