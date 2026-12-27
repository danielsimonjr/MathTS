# primorial

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/arithmetic-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/arithmetic-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
primorial(n: number): bigint
```

**See Also:** [`bigOmega`](../a-b/bigOmega.md) · [`collatzSteps`](../c-e/collatzSteps.md) · [`digitSum`](../c-e/digitSum.md) · [`digitalRoot`](../c-e/digitalRoot.md) · [`integerNthRoot`](../i-l/integerNthRoot.md) · [`isPerfect`](../i-l/isPerfect.md) · [`isPerfectPower`](../i-l/isPerfectPower.md) · [`isPrimePower`](../i-l/isPrimePower.md)
<!-- END GENERATED -->

Compute the product of all primes up to n as an exact bigint (the primorial n#).

## Details

- `primorial(n)` is the product of every prime `p <= n`; `primorial(0)` and `primorial(1)` are `1n`.
- The primes are found with a sieve and multiplied as a balanced tree, which keeps the bigint operands closer in size.
- `n` must be a non-negative safe integer, and an allocation guard rejects values above 10,000,000.

## Examples

### Basic Examples

```ts
primorial(7); // => 210n
primorial(10); // => 210n
```

### Scope

```ts
primorial(0); // => 1n
primorial(1); // => 1n
```

## See Also

[`factorInteger`](../f-h/factorInteger.md) for the primes of one integer, [`primes`](primes.md) for a list of primes, and [`factorial`](../../../statistics/counting/b-s/factorial.md) for the product of all integers up to n.
