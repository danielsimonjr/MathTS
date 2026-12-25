# carmichaelLambda

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/discrete/number-theory.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/discrete/number-theory.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
carmichaelLambda(args_0: number): number
carmichaelLambda(args_0: bigint): bigint
carmichaelLambda(args_0: Fraction): Fraction
carmichaelLambda(...args: unknown[]): number | bigint | Fraction
```

**See Also:** [`chineseRemainder`](../c-2/chineseRemainder.md) · [`divisorSigma`](../d-1/divisorSigma.md) · [`divisors`](../d-1/divisors.md) · [`eulerPhi`](../e-1/eulerPhi.md) · [`jacobiSymbol`](../j/jacobiSymbol.md) · [`moebiusMu`](../m-1/moebiusMu.md) · [`nextPrime`](../n-1/nextPrime.md) · [`prime`](../p-3/prime.md)
<!-- END GENERATED -->

Carmichael function: the exponent of the multiplicative group modulo `n`.

## Details

- `n` — Integer input.

## Examples

### Basic Examples

```ts
carmichaelLambda(12); // => 2
```

## See Also

[`eulerPhi`](../e-1/eulerPhi.md) bounds this exponent.
