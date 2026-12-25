# bitOr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/bitwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/bitwise.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bitOr(args_0: number, args_1: number): number
bitOr(args_0: bigint, args_1: bigint): bigint
bitOr(args_0: BigNumber, args_1: BigNumber): BigNumber
bitOr(args_0: Int32Array<ArrayBufferLike>, args_1: Int32Array<ArrayBufferLike>): Int32Array<ArrayBufferLike>
bitOr(...args: unknown[]): number | bigint | BigNumber | Int32Array<ArrayBufferLike>
```

**See Also:** [`bitAnd`](../b-1/bitAnd.md) · [`bitNot`](bitNot.md) · [`bitXor`](bitXor.md) · [`leftShift`](../l-2/leftShift.md) · [`rightArithShift`](../r-1/rightArithShift.md) · [`rightLogShift`](../r-2/rightLogShift.md)
<!-- END GENERATED -->

Bitwise OR of two integers.

## Details

- `x`, `y` — Integer operands with the same type support as `bitAnd`.

## Examples

### Basic Examples

```ts
bitOr(0b1010, 0b1100); // => 14
```

## See Also

[`bitAnd`](../b-1/bitAnd.md) and [`bitXor`](bitXor.md).
