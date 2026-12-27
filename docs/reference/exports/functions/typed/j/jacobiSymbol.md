# jacobiSymbol

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/discrete/number-theory.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/discrete/number-theory.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
jacobiSymbol(args_0: number, args_1: number): number
jacobiSymbol(args_0: bigint, args_1: bigint): bigint
jacobiSymbol(args_0: bigint | Fraction, args_1: Fraction): Fraction
jacobiSymbol(args_0: Fraction, args_1: bigint): Fraction
jacobiSymbol(...args: unknown[]): number | bigint | Fraction
```

**See Also:** [`carmichaelLambda`](../c-1/carmichaelLambda.md) · [`chineseRemainder`](../c-2/chineseRemainder.md) · [`divisorSigma`](../d-1/divisorSigma.md) · [`divisors`](../d-1/divisors.md) · [`eulerPhi`](../e-1/eulerPhi.md) · [`moebiusMu`](../m-1/moebiusMu.md) · [`nextPrime`](../n-1/nextPrime.md) · [`prime`](../p-3/prime.md)
<!-- END GENERATED -->

Jacobi symbol `(a/n)` for an odd `n`.

## Details

- `a`, `n` — Integers; `n` must be odd and positive.

## Examples

### Basic Examples

```ts
jacobiSymbol(5, 15); // => 0
```

## See Also

[`isPrime`](../i-1/isPrime.md) and [`primeFactors`](../p-3/primeFactors.md) relate to quadratic residues.
