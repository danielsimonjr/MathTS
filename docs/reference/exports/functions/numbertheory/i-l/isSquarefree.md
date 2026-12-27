# isSquarefree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/arithmetic-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/arithmetic-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
isSquarefree(n: number): boolean
```

**See Also:** [`bigOmega`](../a-b/bigOmega.md) · [`collatzSteps`](../c-e/collatzSteps.md) · [`digitSum`](../c-e/digitSum.md) · [`digitalRoot`](../c-e/digitalRoot.md) · [`integerNthRoot`](integerNthRoot.md) · [`isPerfect`](isPerfect.md) · [`isPerfectPower`](isPerfectPower.md) · [`isPrimePower`](isPrimePower.md)
<!-- END GENERATED -->

Test whether a positive integer has no squared prime factor.

## Details

- `isSquarefree(n)` is true exactly when every exponent in the factorization of `n` is 1.
- It is true for 1 and for products of distinct primes, and false when any prime divides `n` at least twice.
- The argument must be a positive safe integer.

## Examples

### Basic Examples

```ts
isSquarefree(30); // => true
isSquarefree(12); // => false
```

### Properties and Relations

```ts
isSquarefree(1); // => true
isSquarefree(49); // => false
```

## See Also

[`factorInteger`](../f-h/factorInteger.md) for the exponents, [`radical`](../r-t/radical.md) for the product of distinct primes, and `mobiusMu` for the related Möbius function.
