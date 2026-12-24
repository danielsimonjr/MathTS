# bitSet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/bits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/bits.ts)

**Surfaces:** functions export

**Usage**

```ts
bitSet(n: number, k: number): number
bitSet(n: bigint, k: number | bigint): bigint
bitSet(n: number | bigint, k: number | bigint): number | bigint
```

**See Also:** [`bitClear`](bitClear.md) · [`bitFlip`](bitFlip.md) · [`bitGet`](bitGet.md) · [`bitLength`](bitLength.md)
<!-- END GENERATED -->

Set one bit of an integer to 1 using two's-complement semantics.

## Details

- `bitSet(n, k)` sets bit `k` (0 is the least significant bit) and returns the same numeric type as `n`.
- For negative `n`, bits above the magnitude are already 1, so setting one of those bits leaves `n` unchanged.
- A negative index throws `RangeError`; a number result above the safe-integer range also throws, while bigint results are exact.

## Examples

### Basic Examples

```ts
bitSet(0, 3); // => 8
bitSet(5, 1); // => 7
```

### Scope

```ts
bitSet(-2, 0); // => -1
bitSet(0n, 64); // => 18446744073709551616n
```

## See Also

[`bitClear`](bitClear.md) for forcing a bit to 0, [`bitFlip`](bitFlip.md) for toggling, and [`bitGet`](bitGet.md) for reading.
