# bitAnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/bitwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/bitwise.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bitAnd(args_0: number, args_1: number): number
bitAnd(args_0: bigint, args_1: bigint): bigint
bitAnd(args_0: BigNumber, args_1: BigNumber): BigNumber
bitAnd(args_0: Int32Array<ArrayBufferLike>, args_1: Int32Array<ArrayBufferLike>): Int32Array<ArrayBufferLike>
bitAnd(...args: unknown[]): number | bigint | BigNumber | Int32Array<ArrayBufferLike>
```

**See Also:** [`bitNot`](../b-2/bitNot.md) · [`bitOr`](../b-2/bitOr.md) · [`bitXor`](../b-2/bitXor.md) · [`leftShift`](../l-2/leftShift.md) · [`rightArithShift`](../r-1/rightArithShift.md) · [`rightLogShift`](../r-2/rightLogShift.md)
<!-- END GENERATED -->

Bitwise AND of two integers, polymorphic over number, bigint, `BigNumber`, and `Int32Array`.

## Details

- `x`, `y` — Integer operands; an `Int32Array` pair returns a new `Int32Array`, and a length mismatch throws `RangeError`.
- `BigNumber` operands run through native `bigint`: a non-integer operand throws, a `NaN` operand gives `BigNumber` `NaN`.

## Examples

### Basic Examples

```ts
bitAnd(0b1010, 0b1100); // => 8
bitAnd(53n, 131n); // => 1n
```

## See Also

[`bitOr`](../b-2/bitOr.md) and [`bitXor`](../b-2/bitXor.md) are the other binary gates.
