# prevPrime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/modular.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/modular.ts)

**Surfaces:** functions export

**Usage**

```ts
prevPrime(n: number): number
```

**See Also:** [`isCarmichael`](../i-l/isCarmichael.md) · [`legendreSymbol`](../i-l/legendreSymbol.md) · [`modPow`](../m-o/modPow.md) · [`sqrtMod`](../r-t/sqrtMod.md)
<!-- END GENERATED -->

Find the largest prime strictly below a given integer.

## Details

- `prevPrime(n)` searches downward from `n - 1` and returns the first prime it finds.
- `n` must be a safe integer greater than 2; `n <= 2` throws `RangeError`.

## Examples

### Basic Examples

```ts
prevPrime(10); // => 7
prevPrime(3); // => 2
```

### Properties and Relations

```ts
prevPrime(20); // => 19
prevPrime(100); // => 97
```

## See Also

[`nextPrime`](../../typed/n-1/nextPrime.md) for the next prime above a value and [`isPrime`](../../typed/i-1/isPrime.md) for the primality test.
