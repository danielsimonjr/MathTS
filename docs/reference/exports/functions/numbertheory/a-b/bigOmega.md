# bigOmega

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/arithmetic-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/arithmetic-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
bigOmega(n: number): number
```

**See Also:** [`collatzSteps`](../c-e/collatzSteps.md) · [`digitSum`](../c-e/digitSum.md) · [`digitalRoot`](../c-e/digitalRoot.md) · [`integerNthRoot`](../i-l/integerNthRoot.md) · [`isPerfect`](../i-l/isPerfect.md) · [`isPerfectPower`](../i-l/isPerfectPower.md) · [`isPrimePower`](../i-l/isPrimePower.md) · [`isSquarefree`](../i-l/isSquarefree.md)
<!-- END GENERATED -->

Count the prime factors of a positive integer with multiplicity (the arithmetic function Ω).

## Details

- `bigOmega(n)` is `Ω(n)`, the sum of the exponents in the prime factorization of `n`.
- It differs from `smallOmega`, which counts each distinct prime once: `bigOmega(12)` is 3 because `12 = 2^2 · 3`.
- `n` must be a positive safe integer; `bigOmega(1)` is 0 because 1 has no prime factors.

## Examples

### Basic Examples

```ts
bigOmega(12); // => 3
bigOmega(1); // => 0
```

### Properties and Relations

```ts
bigOmega(1024); // => 10
bigOmega(360) === bigOmega(2 ** 3 * 3 ** 2 * 5); // => true
```

## See Also

[`smallOmega`](../r-t/smallOmega.md) for the number of distinct primes, [`factorInteger`](../f-h/factorInteger.md) for the factorization itself, [`liouvilleLambda`](../i-l/liouvilleLambda.md), which uses Ω modulo 2, and [`vonMangoldt`](../v-z/vonMangoldt.md), which detects prime powers.
