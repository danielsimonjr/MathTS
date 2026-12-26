# stirlingS2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/exact/counting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/exact/counting.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
stirlingS2(args_0: bigint, args_1: bigint): bigint
stirlingS2(args_0: Fraction, args_1: BigNumber): never
stirlingS2(args_0: BigNumber, args_1: Fraction): never
stirlingS2(args_0: bigint, args_1: Fraction): Fraction
stirlingS2(args_0: bigint, args_1: number): bigint
stirlingS2(args_0: number, args_1: bigint): bigint
stirlingS2(args_0: Fraction, args_1: bigint | Fraction): Fraction
stirlingS2(...args: unknown[]): unknown
```

**See Also:** [`bellNumbers`](../b-1/bellNumbers.md) · [`catalan`](../c-1/catalan.md) · [`composition`](../c-3/composition.md) · [`invmod`](../i-1/invmod.md) · [`isPrime`](../i-1/isPrime.md)
<!-- END GENERATED -->

Stirling numbers of the second kind: partitions of `n` elements into `k` non-empty subsets.

## Details

- `n`, `k` — Integers.
- Exact arguments (bigint `n`) return exact bigint results on the Bell triangle.

## Examples

### Basic Examples

```ts
stirlingS2(5, 3); // => 25
stirlingS2(5n, 3n); // => 25n
```

## See Also

[`bellNumbers`](../b-1/bellNumbers.md) sums over `k`.
