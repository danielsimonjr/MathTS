# bitFlip

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/bits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/bits.ts)

**Surfaces:** functions export

**Usage**

```ts
bitFlip(n: number, k: number): number
bitFlip(n: bigint, k: number | bigint): bigint
bitFlip(n: number | bigint, k: number | bigint): number | bigint
```

**See Also:** [`bitClear`](bitClear.md) · [`bitGet`](bitGet.md) · [`bitLength`](bitLength.md) · [`bitSet`](bitSet.md)
<!-- END GENERATED -->

Toggle one bit of an integer using two's-complement semantics.

## Details

- `bitFlip(n, k)` inverts bit `k` (0 is the least significant bit), equivalent to `n XOR 2^k` in exact arithmetic.
- It preserves the numeric type of `n`; bigint results are exact and large number results are range-checked.
- A negative index throws `RangeError`.

## Examples

### Basic Examples

```ts
bitFlip(5, 1); // => 7
bitFlip(7, 1); // => 5
```

### Scope

```ts
bitFlip(-1, 0); // => -2
bitFlip(0n, 64); // => 18446744073709551616n
```

## See Also

[`bitClear`](bitClear.md) and [`bitSet`](bitSet.md) for forcing a bit to a known value, and [`bitGet`](bitGet.md) for reading it.
