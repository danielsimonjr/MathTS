# chineseRemainder

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/discrete/number-theory.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/discrete/number-theory.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
chineseRemainder(...args: unknown[]): number | bigint
```

**See Also:** [`carmichaelLambda`](../c-1/carmichaelLambda.md) · [`divisorSigma`](../d-1/divisorSigma.md) · [`divisors`](../d-1/divisors.md) · [`eulerPhi`](../e-1/eulerPhi.md) · [`jacobiSymbol`](../j/jacobiSymbol.md) · [`moebiusMu`](../m-1/moebiusMu.md) · [`nextPrime`](../n-1/nextPrime.md) · [`prime`](../p-3/prime.md)
<!-- END GENERATED -->

Solve a system of congruences by the Chinese remainder theorem.

## Details

- `remainders` — One remainder per congruence.
- `moduli` — Pairwise coprime moduli.

## Examples

### Basic Examples

```ts
chineseRemainder([2, 3], [5, 7]); // => 17
```

## See Also

[[`invmod`](../i-1/invmod.md)](../i-1/invmod.md) is the modular inverse.
