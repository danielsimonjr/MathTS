# NSum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/symbolic-sums/numeric-sums.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/symbolic-sums/numeric-sums.ts)

**Surfaces:** functions export

**Usage**

```ts
NSum(expr: string, k: string, a: number, b: number, options?: NSumOptions): number
NSum(term: (k: number) => number, a: number, b: number, options?: NSumOptions): number
NSum(expr: string | Term, k: string | number, a: number, b?: number | NSumOptions, options?: NSumOptions): number
```

**See Also:** [`NProduct`](NProduct.md)
<!-- END GENERATED -->

The numerical value of a finite or infinite sum.

## Details

- `NSum(expr, k, a, b, options?)` computes the sum of the term for `k = a` to `b`; the term is a text in the index, or a function of it. `b` can be `Infinity`.
- A finite sum is added with compensation. An infinite sum is accelerated: Chebyshev weights (Cohen, Rodriguez Villegas and Zagier) for an alternating series, the condensation of van Wijngaarden for terms of one sign, Wynn's epsilon algorithm for other signs, and Levin's u transformation or the Euler-Maclaurin formula as alternatives; `'Automatic'` selects from the signs and ratios of the terms.
- `options.method` names a rule (`'EulerMaclaurin'`, `'Condensation'`, `'AlternatingSigns'`, `'WynnEpsilon'`, `'LevinU'`); `options.tolerance` (default `1e-10`) bounds the relative error, and `options.maxTerms` (default `1000000`) bounds the terms.
- Throws a RangeError when the bounds are not integers or the term is NaN, and a NumericError when the series diverges or the tolerance is not reached.

## Examples

### Basic Examples

```ts
NSum('1/k^2', 'k', 1, Infinity); // => 1.6449340668482264
NSum((k) => (-1) ** k / (k + 1), 0, Infinity); // => 0.6931471805599453
```

## See Also

[`NProduct`](NProduct.md), [`summation`](../s-2/summation.md), [`AsymptoticSum`](../a-1/AsymptoticSum.md).
