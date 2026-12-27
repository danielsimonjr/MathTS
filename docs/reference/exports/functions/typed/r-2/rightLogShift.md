# rightLogShift

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/bitwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/bitwise.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rightLogShift(args_0: number, args_1: number): number
rightLogShift(args_0: bigint, args_1: bigint): bigint
rightLogShift(args_0: Int32Array<ArrayBufferLike>, args_1: Int32Array<ArrayBufferLike>): Int32Array<ArrayBufferLike>
rightLogShift(...args: unknown[]): number | bigint | Int32Array<ArrayBufferLike>
```

**See Also:** [`bitAnd`](../b-1/bitAnd.md) · [`bitNot`](../b-2/bitNot.md) · [`bitOr`](../b-2/bitOr.md) · [`bitXor`](../b-2/bitXor.md) · [`leftShift`](../l-2/leftShift.md) · [`rightArithShift`](../r-1/rightArithShift.md)
<!-- END GENERATED -->

Logical right shift `x >>> y`, filling with zeros.

## Details

- `x`, `y` — Integer operands with the same type support as `bitAnd`.

## Examples

### Basic Examples

```ts
rightLogShift(8, 2); // => 2
```

## See Also

[`rightArithShift`](../r-1/rightArithShift.md) keeps the sign.
