# leftShift

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/bitwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/bitwise.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
leftShift(args_0: number, args_1: number): number
leftShift(args_0: bigint, args_1: bigint): bigint
leftShift(args_0: BigNumber, args_1: BigNumber): BigNumber
leftShift(args_0: Int32Array<ArrayBufferLike>, args_1: Int32Array<ArrayBufferLike>): Int32Array<ArrayBufferLike>
leftShift(...args: unknown[]): number | bigint | BigNumber | Int32Array<ArrayBufferLike>
```

**See Also:** [`bitAnd`](../b-1/bitAnd.md) · [`bitNot`](../b-2/bitNot.md) · [`bitOr`](../b-2/bitOr.md) · [`bitXor`](../b-2/bitXor.md) · [`rightArithShift`](../r-1/rightArithShift.md) · [`rightLogShift`](../r-2/rightLogShift.md)
<!-- END GENERATED -->

Bitwise left shift `x << y`.

## Details

- `x`, `y` — Integer operands with the same type support as `bitAnd`.

## Examples

### Basic Examples

```ts
leftShift(4, 2); // => 16
```

## See Also

[`rightArithShift`](../r-1/rightArithShift.md) and [`rightLogShift`](../r-2/rightLogShift.md).
