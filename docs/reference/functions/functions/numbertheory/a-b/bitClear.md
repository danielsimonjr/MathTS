# bitClear

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/bits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/bits.ts)

**Surfaces:** functions export

**Usage**

```ts
bitClear(n: number, k: number): number
bitClear(n: bigint, k: number | bigint): bigint
bitClear(n: number | bigint, k: number | bigint): number | bigint
```

**See Also:** [`bitFlip`](bitFlip.md) · [`bitGet`](bitGet.md) · [`bitLength`](bitLength.md) · [`bitSet`](bitSet.md)
<!-- END GENERATED -->

Clear one bit of an integer to 0 using two's-complement semantics.

## Details

- `bitClear(n, k)` clears bit `k`, where bit 0 is the least significant bit, and returns the same numeric type as `n`.
- Negative integers use two's-complement semantics, so clearing a bit above the magnitude leaves a negative result.
- `k` must be non-negative; a number result that leaves the safe-integer range throws `RangeError`, while bigint results stay exact.

## Examples

### Basic Examples

```ts
bitClear(7, 1); // => 5
bitClear(-1, 0); // => -2
```

### Scope

```ts
bitClear((1n << 80n) | 1n, 80); // => 1n
bitClear(0, 100); // => 0
```

## See Also

[`bitSet`](bitSet.md) for the inverse operation, [`bitFlip`](bitFlip.md) for toggling, and [`bitGet`](bitGet.md) for reading one bit.
