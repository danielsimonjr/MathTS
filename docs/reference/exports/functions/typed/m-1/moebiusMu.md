# moebiusMu

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/discrete/number-theory.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/discrete/number-theory.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
moebiusMu(args_0: number): number
moebiusMu(args_0: bigint): bigint
moebiusMu(args_0: Fraction): Fraction
moebiusMu(...args: unknown[]): number | bigint | Fraction
```

**See Also:** [`carmichaelLambda`](../c-1/carmichaelLambda.md) · [`chineseRemainder`](../c-2/chineseRemainder.md) · [`divisorSigma`](../d-1/divisorSigma.md) · [`divisors`](../d-1/divisors.md) · [`eulerPhi`](../e-1/eulerPhi.md) · [`jacobiSymbol`](../j/jacobiSymbol.md) · [`nextPrime`](../n-1/nextPrime.md) · [`prime`](../p-3/prime.md)
<!-- END GENERATED -->

Moebius mu of an integer: 0 when a squared prime divides it, else `-1` or `1` by the prime count.

## Details

- `n` — Integer input.

## Examples

### Basic Examples

```ts
moebiusMu(30); // => -1
moebiusMu(12); // => 0
```

## See Also

[`eulerPhi`](../e-1/eulerPhi.md) counts coprimes.
