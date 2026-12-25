# rightArithShift

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/bitwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/bitwise.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rightArithShift(args_0: number, args_1: number): number
rightArithShift(args_0: bigint, args_1: bigint): bigint
rightArithShift(args_0: BigNumber, args_1: BigNumber): BigNumber
rightArithShift(args_0: Int32Array<ArrayBufferLike>, args_1: Int32Array<ArrayBufferLike>): Int32Array<ArrayBufferLike>
rightArithShift(...args: unknown[]): number | bigint | BigNumber | Int32Array<ArrayBufferLike>
```

**See Also:** [`bitAnd`](../b-1/bitAnd.md) · [`bitNot`](../b-2/bitNot.md) · [`bitOr`](../b-2/bitOr.md) · [`bitXor`](../b-2/bitXor.md) · [`leftShift`](../l-2/leftShift.md) · [`rightLogShift`](../r-2/rightLogShift.md)
<!-- END GENERATED -->

Signed arithmetic right shift `x >> y`, keeping the sign bit.

## Details

- `x`, `y` — Integer operands with the same type support as `bitAnd`.

## Examples

### Basic Examples

```ts
rightArithShift(-8, 2); // => -2
```

## See Also

[`rightLogShift`](../r-2/rightLogShift.md) shifts logically instead.
