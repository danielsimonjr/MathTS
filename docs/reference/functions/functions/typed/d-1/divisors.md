# divisors

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/discrete/number-theory.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/discrete/number-theory.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
divisors(args_0: string): string[]
divisors(args_0: number): number[]
divisors(args_0: bigint): readonly bigint[]
divisors(args_0: Fraction): Fraction[]
divisors(args_0: string, args_1: string): string[]
divisors(...args: unknown[]): string[] | number[] | Fraction[] | readonly bigint[]
```

**See Also:** [`carmichaelLambda`](../c-1/carmichaelLambda.md) · [`chineseRemainder`](../c-2/chineseRemainder.md) · [`divisorSigma`](divisorSigma.md) · [`eulerPhi`](../e-1/eulerPhi.md) · [`jacobiSymbol`](../j/jacobiSymbol.md) · [`moebiusMu`](../m-1/moebiusMu.md) · [`nextPrime`](../n-1/nextPrime.md) · [`prime`](../p-3/prime.md)
<!-- END GENERATED -->

All positive divisors of an integer, sorted.

## Details

- `n` — Integer input.

## Examples

### Basic Examples

```ts
divisors(12); // => [1, 2, 3, 4, 6, 12]
```

## See Also

[`divisorSigma`](divisorSigma.md) sums them.
