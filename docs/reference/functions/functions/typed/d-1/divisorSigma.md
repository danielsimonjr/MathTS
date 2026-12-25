# divisorSigma

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/discrete/number-theory.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/discrete/number-theory.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
divisorSigma(args_0: number): number
divisorSigma(args_0: bigint): bigint
divisorSigma(args_0: number, args_1: number): number
divisorSigma(args_0: Fraction): Fraction
divisorSigma(args_0: bigint, args_1: bigint): bigint
divisorSigma(args_0: Fraction, args_1: bigint | Fraction): Fraction
divisorSigma(args_0: bigint, args_1: Fraction): Fraction
divisorSigma(...args: unknown[]): number | bigint | Fraction
```

**See Also:** [`carmichaelLambda`](../c-1/carmichaelLambda.md) · [`chineseRemainder`](../c-2/chineseRemainder.md) · [`divisors`](divisors.md) · [`eulerPhi`](../e-1/eulerPhi.md) · [`jacobiSymbol`](../j/jacobiSymbol.md) · [`moebiusMu`](../m-1/moebiusMu.md) · [`nextPrime`](../n-1/nextPrime.md) · [`prime`](../p-3/prime.md)
<!-- END GENERATED -->

Sum of the positive divisors of an integer.

## Details

- `n` — Integer input.

## Examples

### Basic Examples

```ts
divisorSigma(12); // => 28
```

## See Also

[[`divisors`](divisors.md)](divisors.md) lists them.
