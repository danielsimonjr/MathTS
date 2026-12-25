# composition

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/exact/counting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/exact/counting.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
composition(args_0: bigint, args_1: bigint): bigint
composition(args_0: bigint | Fraction, args_1: Fraction): Fraction
composition(args_0: Fraction, args_1: bigint): Fraction
composition(args_0: number, args_1: number | bigint | Fraction): number
composition(args_0: bigint | Fraction, args_1: number): number
composition(args_0: Fraction, args_1: BigNumber): never
composition(args_0: BigNumber, args_1: Fraction): never
composition(...args: unknown[]): unknown
```

**See Also:** [`bellNumbers`](../b-1/bellNumbers.md) · [`catalan`](../c-1/catalan.md) · [`invmod`](../i-1/invmod.md) · [`isPrime`](../i-1/isPrime.md) · [`stirlingS2`](../s-2/stirlingS2.md)
<!-- END GENERATED -->

Number of compositions of `n` into `k` positive parts: `C(n - 1, k - 1)`, exactly.

## Details

- `n`, `k` — Positive integers with `k <= n` (else `TypeError`).
- Two exact arguments give an exact result (bigint or Fraction).

## Examples

### Basic Examples

```ts
composition(4, 2); // => 3
composition(4n, 2n); // => 3n
```

## See Also

[[`catalan`](../c-1/catalan.md)](../c-1/catalan.md) and [[`partitions`](../p-1/partitions.md)](../p-1/partitions.md).
