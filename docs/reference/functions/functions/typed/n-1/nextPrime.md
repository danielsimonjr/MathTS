# nextPrime

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/discrete/number-theory.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/discrete/number-theory.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
nextPrime(args_0: number): number
nextPrime(args_0: bigint): bigint
nextPrime(args_0: Fraction): Fraction
nextPrime(...args: unknown[]): number | bigint | Fraction
```

**See Also:** [`carmichaelLambda`](../c-1/carmichaelLambda.md) · [`chineseRemainder`](../c-2/chineseRemainder.md) · [`divisorSigma`](../d-1/divisorSigma.md) · [`divisors`](../d-1/divisors.md) · [`eulerPhi`](../e-1/eulerPhi.md) · [`jacobiSymbol`](../j/jacobiSymbol.md) · [`moebiusMu`](../m-1/moebiusMu.md) · [`prime`](../p-3/prime.md)
<!-- END GENERATED -->

Smallest prime strictly greater than `n`.

## Details

- `n` — Non-negative finite number below `Number.MAX_SAFE_INTEGER`.
- Exact arguments keep an exact result: a bigint input gives a bigint result.

## Examples

### Basic Examples

```ts
nextPrime(10); // => 11
nextPrime(7); // => 11
```

## See Also

[[`prime`](../p-3/prime.md)](../p-3/prime.md) indexes, [`isPrime`](../i-1/isPrime.md) tests.
