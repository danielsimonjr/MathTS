# bitXor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/bitwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/bitwise.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bitXor(args_0: number, args_1: number): number
bitXor(args_0: bigint, args_1: bigint): bigint
bitXor(args_0: BigNumber, args_1: BigNumber): BigNumber
bitXor(args_0: Int32Array<ArrayBufferLike>, args_1: Int32Array<ArrayBufferLike>): Int32Array<ArrayBufferLike>
bitXor(...args: unknown[]): number | bigint | BigNumber | Int32Array<ArrayBufferLike>
```

**See Also:** [`bitAnd`](../b-1/bitAnd.md) · [`bitNot`](bitNot.md) · [`bitOr`](bitOr.md) · [`leftShift`](../l-2/leftShift.md) · [`rightArithShift`](../r-1/rightArithShift.md) · [`rightLogShift`](../r-2/rightLogShift.md)
<!-- END GENERATED -->

Bitwise exclusive OR of two integers.

## Details

- `x`, `y` — Integer operands with the same type support as `bitAnd`.

## Examples

### Basic Examples

```ts
bitXor(0b1010, 0b1100); // => 6
```

## See Also

[`bitNot`](bitNot.md) negates all bits.
