# DivisorSigma

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/factor-integer.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/factor-integer.ts)

**Surfaces:** functions export

**Usage**

```ts
DivisorSigma(k: number, n: number): number
DivisorSigma(k: bigint, n: bigint): bigint
DivisorSigma(k: number | bigint, n: number | bigint): number | bigint
```

**See Also:** [`factorInteger`](../f-h/factorInteger.md)
<!-- END GENERATED -->

Sum the k-th powers of the divisors of n using the Wolfram argument order DivisorSigma[k, n].

## Details

- `DivisorSigma(k, n)` returns `σ_k(n) = Σ d^k` over the positive divisors of `n`.
- The first argument is the power and the second is the integer; the native `divisorSigma(n, k)` keeps the opposite order and defaults `k` to 1.
- Number arguments give a number and bigint arguments give an exact bigint; `k` is a non-negative integer and `n` is positive.

## Examples

### Basic Examples

```ts
DivisorSigma(1, 6); // => 12
DivisorSigma(2, 12); // => 210
```

### Scope

```ts
DivisorSigma(1n, 6n); // => 12n
DivisorSigma(0, 12); // => 6
```

## See Also

[`divisorSum`](divisorSum.md) for the `k = 1` case, [`factorInteger`](../f-h/factorInteger.md) for the factorization that supplies the divisors, and [`isPerfect`](../i-l/isPerfect.md), which tests `σ(n) = 2n`.
