# bitGet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/bits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/bits.ts)

**Surfaces:** functions export

**Usage**

```ts
bitGet(n: number | bigint, k: number | bigint): 0 | 1
```

**See Also:** [`bitClear`](bitClear.md) · [`bitFlip`](bitFlip.md) · [`bitLength`](bitLength.md) · [`bitSet`](bitSet.md)
<!-- END GENERATED -->

Read one bit of an integer as 0 or 1.

## Details

- `bitGet(n, k)` returns bit `k` of `n`, with bit 0 the least significant bit, as `0` or `1`.
- Negative values use two's-complement semantics: every bit above the magnitude is 1, so `bitGet(-1, k)` is 1 for every `k >= 0`.
- A negative index throws `RangeError`.

## Examples

### Basic Examples

```ts
bitGet(10, 1); // => 1
bitGet(10, 2); // => 0
```

### Scope

```ts
bitGet(-1, 5); // => 1
bitGet(10n, 3); // => 1
```

## See Also

[`bitSet`](bitSet.md), [`bitClear`](bitClear.md), and [`bitFlip`](bitFlip.md) for changing a bit, and [`bitLength`](bitLength.md) for the number of significant bits.
