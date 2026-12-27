# isCarmichael

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/modular.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/modular.ts)

**Surfaces:** functions export

**Usage**

```ts
isCarmichael(n: number): boolean
```

**See Also:** [`legendreSymbol`](legendreSymbol.md) · [`modPow`](../m-o/modPow.md) · [`prevPrime`](../p-q/prevPrime.md) · [`sqrtMod`](../r-t/sqrtMod.md)
<!-- END GENERATED -->

Test whether an integer is a Carmichael number using Korselt's criterion.

## Details

- `isCarmichael(n)` is true when `n` is composite, squarefree, and `p - 1` divides `n - 1` for every prime factor `p` of `n`.
- It returns false for primes, prime powers with an exponent above 1, and any composite that fails the divisibility condition.
- Values below 2 return false.

## Examples

### Basic Examples

```ts
isCarmichael(561); // => true
isCarmichael(560); // => false
```

### Properties and Relations

```ts
isCarmichael(7); // => false
isCarmichael(1105); // => true
```

## See Also

[`isPrime`](../../typed/i-1/isPrime.md) for the primality test, [`factorInteger`](../f-h/factorInteger.md) for the squarefree factorization, and [`modPow`](../m-o/modPow.md) for the Fermat congruence behind the criterion.
