# isPrimePower

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/arithmetic-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/arithmetic-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
isPrimePower(n: number): { p: number; k: number } | null
```

**See Also:** [`bigOmega`](../a-b/bigOmega.md) · [`collatzSteps`](../c-e/collatzSteps.md) · [`digitSum`](../c-e/digitSum.md) · [`digitalRoot`](../c-e/digitalRoot.md) · [`integerNthRoot`](integerNthRoot.md) · [`isPerfect`](isPerfect.md) · [`isPerfectPower`](isPerfectPower.md) · [`isSquarefree`](isSquarefree.md)
<!-- END GENERATED -->

Test whether a number is a power of one prime and return that prime and exponent.

## Details

- `isPrimePower(n)` returns `{ p, k }` when `n = p^k` with `p` prime and `k >= 1`; otherwise it returns `null`.
- A prime itself is included with `k = 1`. The test uses the complete factorization and succeeds only when it has one distinct prime.
- Values below 2 return `null`.

## Examples

### Basic Examples

```ts
isPrimePower(27); // => {"p":3,"k":3}
isPrimePower(12); // => null
```

### Properties and Relations

```ts
isPrimePower(7); // => {"p":7,"k":1}
isPrimePower(1); // => null
```

## See Also

[`isPerfectPower`](isPerfectPower.md) for any integer base, [`factorInteger`](../f-h/factorInteger.md) for all prime factors, and [`isPrime`](../../typed/i-1/isPrime.md) for the primality test.
