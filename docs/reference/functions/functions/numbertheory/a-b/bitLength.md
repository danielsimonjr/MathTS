# bitLength

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/parity-1662/bits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/parity-1662/bits.ts)

**Surfaces:** functions export

**Usage**

```ts
bitLength(n: number | bigint): number
```

**See Also:** [`bitClear`](bitClear.md) · [`bitFlip`](bitFlip.md) · [`bitGet`](bitGet.md) · [`bitSet`](bitSet.md)
<!-- END GENERATED -->

Count the binary digits needed to represent an integer.

## Details

- For `n >= 0`, `bitLength(n)` is `floor(log2(n)) + 1`, with `bitLength(0)` defined as 0.
- For negative `n` it follows Wolfram `BitLength`: `bitLength(n) = bitLength(~n)`, so -1 gives 0 and -5 gives 3.
- It accepts number or bigint input and returns a number.

## Examples

### Basic Examples

```ts
bitLength(8); // => 4
bitLength(0); // => 0
```

### Scope

```ts
bitLength(-5); // => 3
bitLength(-1); // => 0
```

## See Also

[`bitGet`](bitGet.md) for individual bits and [`integerLength`](../i-l/integerLength.md) for the digit count in any base.
