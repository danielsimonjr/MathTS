# eulerPhi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/discrete/number-theory.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/discrete/number-theory.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
eulerPhi(args_0: number): number
eulerPhi(args_0: bigint): bigint
eulerPhi(args_0: Fraction): Fraction
eulerPhi(...args: unknown[]): number | bigint | Fraction
```

**See Also:** [`carmichaelLambda`](../c-1/carmichaelLambda.md) · [`chineseRemainder`](../c-2/chineseRemainder.md) · [`divisorSigma`](../d-1/divisorSigma.md) · [`divisors`](../d-1/divisors.md) · [`jacobiSymbol`](../j/jacobiSymbol.md) · [`moebiusMu`](../m-1/moebiusMu.md) · [`nextPrime`](../n-1/nextPrime.md) · [`prime`](../p-3/prime.md)
<!-- END GENERATED -->

Euler totient: the count of integers in `1..n` coprime to `n`.

## Details

- `n` — Integer input.

## Examples

### Basic Examples

```ts
eulerPhi(12); // => 4
```

## See Also

[`moebiusMu`](../m-1/moebiusMu.md) measures square-freeness.
