# bitget

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/bits-and-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/bits-and-predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bitget(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
bitget(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
bitget(args_0: bigint, args_1: bigint): bigint
bitget(args_0: bigint, args_1: number): bigint
bitget(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
bitget(args_0: number, args_1: number): number
bitget(...args: unknown[]): unknown
```

**See Also:** [`bitset`](bitset.md) · [`bitwiseCount`](bitwiseCount.md) · [`boole`](boole.md) · [`cantorStaircase`](cantorStaircase.md) · [`functionInjective`](../f-n/functionInjective.md) · [`functionSign`](../f-n/functionSign.md) · [`heaviside`](../f-n/heaviside.md) · [`numericalOrder`](../f-n/numericalOrder.md)
<!-- END GENERATED -->

Get the bit at a 1-based position.

## Details

- `bitget(a, bit)` returns the `bit`-th bit of `a` with the least significant bit at position 1.
- Number operands must be finite integers and the bit position must be in `[1, 53]`.
- `bigint` operands support bit positions of at least 1; collections broadcast element-wise.

## Examples

### Basic Examples

```ts
bitget(13, 3); // => 1
bitget(13, 2); // => 0
```

### Scope

```ts
bitget(13, [1, 2, 3, 4]); // => [1, 0, 1, 1]
```

### Properties and Relations

```ts
bitget(13n, 3n); // => 1n
```

## See Also

[`bitset`](bitset.md), [`bitwiseCount`](bitwiseCount.md), and [`bitAnd`](../../../functions/typed/b-1/bitAnd.md).
