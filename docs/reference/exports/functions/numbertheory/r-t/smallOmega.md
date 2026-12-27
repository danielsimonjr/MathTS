# smallOmega

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/arithmetic-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/arithmetic-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
smallOmega(n: number): number
```

**See Also:** [`bigOmega`](../a-b/bigOmega.md) · [`collatzSteps`](../c-e/collatzSteps.md) · [`digitSum`](../c-e/digitSum.md) · [`digitalRoot`](../c-e/digitalRoot.md) · [`integerNthRoot`](../i-l/integerNthRoot.md) · [`isPerfect`](../i-l/isPerfect.md) · [`isPerfectPower`](../i-l/isPerfectPower.md) · [`isPrimePower`](../i-l/isPrimePower.md)
<!-- END GENERATED -->

Count the distinct prime factors of a positive integer (the arithmetic function ω).

## Details

- `smallOmega(n)` is `ω(n)`, the number of different primes that divide `n`, ignoring their exponents.
- It differs from `bigOmega`: `smallOmega(12)` is 2 because only 2 and 3 divide 12.
- `n` must be a positive safe integer; `smallOmega(1)` is 0.

## Examples

### Basic Examples

```ts
smallOmega(12); // => 2
smallOmega(30); // => 3
```

### Properties and Relations

```ts
smallOmega(1); // => 0
smallOmega(64); // => 1
```

## See Also

[`bigOmega`](../a-b/bigOmega.md) for counting with multiplicity, [`factorInteger`](../f-h/factorInteger.md) for the factorization, and [`radical`](radical.md) for the product of the distinct primes.
