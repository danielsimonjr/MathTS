# bellNumbers

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/exact/counting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/exact/counting.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bellNumbers(args_0: number): number
bellNumbers(args_0: bigint): bigint
bellNumbers(args_0: Fraction): Fraction
bellNumbers(...args: unknown[]): unknown
```

**See Also:** [`catalan`](../c-1/catalan.md) · [`composition`](../c-3/composition.md) · [`invmod`](../i-1/invmod.md) · [`isPrime`](../i-1/isPrime.md) · [`stirlingS2`](../s-2/stirlingS2.md)
<!-- END GENERATED -->

Bell numbers B(n): the number of set partitions of `n` elements.

## Details

- `n` — Integer (negative throws).
- Exact input keeps an exact result: a bigint argument returns the exact bigint, computed on the Bell triangle; a number argument returns the correctly rounded double.

## Examples

### Basic Examples

```ts
bellNumbers(4); // => 15
bellNumbers(4n); // => 15n
```

## See Also

[`stirlingS2`](../s-2/stirlingS2.md) sums to the Bell number.
