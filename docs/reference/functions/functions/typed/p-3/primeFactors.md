# primeFactors

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/discrete/number-theory.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/discrete/number-theory.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
primeFactors(args_0: number): number[]
primeFactors(args_0: bigint): readonly bigint[]
primeFactors(args_0: Fraction): Fraction[]
primeFactors(...args: unknown[]): number[] | Fraction[] | readonly bigint[]
```

**See Also:** [`carmichaelLambda`](../c-1/carmichaelLambda.md) · [`chineseRemainder`](../c-2/chineseRemainder.md) · [`divisorSigma`](../d-1/divisorSigma.md) · [`divisors`](../d-1/divisors.md) · [`eulerPhi`](../e-1/eulerPhi.md) · [`jacobiSymbol`](../j/jacobiSymbol.md) · [`moebiusMu`](../m-1/moebiusMu.md) · [`nextPrime`](../n-1/nextPrime.md)
<!-- END GENERATED -->

Prime factorization of an integer as a sorted factor list with multiplicity.

## Details

- `n` — Integer input.

## Examples

### Basic Examples

```ts
primeFactors(360); // => [2, 2, 2, 3, 3, 5]
```

## See Also

[[`divisors`](../d-1/divisors.md)](../d-1/divisors.md) lists the factors in product form.
