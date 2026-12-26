# isPerfect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/arithmetic-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/arithmetic-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
isPerfect(n: number | bigint): boolean
```

**See Also:** [`bigOmega`](../a-b/bigOmega.md) · [`collatzSteps`](../c-e/collatzSteps.md) · [`digitSum`](../c-e/digitSum.md) · [`digitalRoot`](../c-e/digitalRoot.md) · [`integerNthRoot`](integerNthRoot.md) · [`isPerfectPower`](isPerfectPower.md) · [`isPrimePower`](isPrimePower.md) · [`isSquarefree`](isSquarefree.md)
<!-- END GENERATED -->

Test whether an integer equals the sum of its proper positive divisors.

## Details

- `isPerfect(n)` is true for a perfect number: `n >= 2` and the sum of its divisors other than itself equals `n`.
- It uses `sigma(n) = 2n`; a `bigint` argument is tested exactly with the bigint divisor sum.
- `1`, `0`, and negative values are not perfect; `28` is the second perfect number.

## Examples

### Basic Examples

```ts
isPerfect(28); // => true
isPerfect(12); // => false
```

### Scope

```ts
isPerfect(33550336n); // => true
isPerfect(1); // => false
```

## See Also

[`divisorSum`](../c-e/divisorSum.md) and [`DivisorSigma`](../c-e/DivisorSigma.md) for divisor sums, [`isPrime`](../../typed/i-1/isPrime.md) for primes, and [`isPerfectPower`](isPerfectPower.md) for powers.
