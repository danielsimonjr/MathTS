# bitNot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/bitwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/bitwise.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bitNot(args_0: number): number
bitNot(args_0: bigint): bigint
bitNot(args_0: BigNumber): BigNumber
bitNot(args_0: Int32Array<ArrayBufferLike>): Int32Array<ArrayBufferLike>
bitNot(...args: unknown[]): unknown
```

**See Also:** [`bitAnd`](../b-1/bitAnd.md) · [`bitOr`](bitOr.md) · [`bitXor`](bitXor.md) · [`leftShift`](../l-2/leftShift.md) · [`rightArithShift`](../r-1/rightArithShift.md) · [`rightLogShift`](../r-2/rightLogShift.md)
<!-- END GENERATED -->

Bitwise NOT of an integer (two's complement negation).

## Details

- `x` — Integer operand with the same type support as `bitAnd`.

## Examples

### Basic Examples

```ts
bitNot(2); // => -3
```

## See Also

[`bitAnd`](../b-1/bitAnd.md), [`bitOr`](bitOr.md), [`bitXor`](bitXor.md).
