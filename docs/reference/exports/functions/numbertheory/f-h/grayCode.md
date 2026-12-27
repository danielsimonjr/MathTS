# grayCode

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numbertheory/sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numbertheory/sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
grayCode(bits: number): number[]
```

**See Also:** [`binomialMod`](../a-b/binomialMod.md) · [`compositionsGen`](../c-e/compositionsGen.md) · [`delannoy`](../c-e/delannoy.md) · [`eulerianNumber`](../c-e/eulerianNumber.md) · [`integerPartitionsGen`](../i-l/integerPartitionsGen.md) · [`lahNumber`](../i-l/lahNumber.md) · [`motzkin`](../m-o/motzkin.md) · [`narayana`](../m-o/narayana.md)
<!-- END GENERATED -->

Generate the binary reflected Gray code of a given width.

## Details

- `grayCode(bits)` returns the `2^bits` codewords in reflected order using `i XOR (i >> 1)`.
- Consecutive codewords differ in exactly one bit, and the last differs from the first in one bit for `bits >= 1`.
- `bits` must be an integer from 0 to 30; `grayCode(0)` is `[0]`.

## Examples

### Basic Examples

```ts
grayCode(3); // => [0, 1, 3, 2, 6, 7, 5, 4]
grayCode(0); // => [0]
```

### Scope

```ts
grayCode(1); // => [0, 1]
grayCode(4); // => [0, 1, 3, 2, 6, 7, 5, 4, 12, 13, 15, 14, 10, 11, 9, 8]
```

## See Also

[`thueMorse`](../r-t/thueMorse.md) and [`rudinShapiro`](../r-t/rudinShapiro.md) for other binary sequences and [`bitFlip`](../a-b/bitFlip.md) for single-bit changes.
