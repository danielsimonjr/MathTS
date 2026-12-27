# bitset

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/bits-and-predicates.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/bits-and-predicates.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bitset(args_0: bigint, args_1: bigint): bigint
bitset(args_0: bigint, args_1: bigint, args_2: number | boolean): bigint
bitset(args_0: bigint, args_1: number): bigint
bitset(args_0: bigint, args_1: number, args_2: number | boolean): bigint
bitset(args_0: number, args_1: number): number
bitset(args_0: number, args_1: number, args_2: number | boolean): number
bitset(...args: unknown[]): unknown
```

**See Also:** [`bitget`](bitget.md) · [`bitwiseCount`](bitwiseCount.md) · [`boole`](boole.md) · [`cantorStaircase`](cantorStaircase.md) · [`functionInjective`](../f-n/functionInjective.md) · [`functionSign`](../f-n/functionSign.md) · [`heaviside`](../f-n/heaviside.md) · [`numericalOrder`](../f-n/numericalOrder.md)
<!-- END GENERATED -->

Set or clear the bit at a 1-based position.

## Details

- `bitset(a, bit)` sets the `bit`-th bit of `a` to 1 by default.
- The third argument selects the target bit: `0`/`false` clears it and `1`/`true` sets it.
- Number operands must be finite integers and the bit position must be in `[1, 53]`.

## Examples

### Basic Examples

```ts
bitset(9, 3); // => 13
bitset(13, 3, 0); // => 9
```

### Scope

```ts
bitset([9, 8], [3, 1]); // => [13, 9]
```

### Properties and Relations

```ts
bitset(9n, 3n); // => 13n
```

## See Also

[`bitget`](bitget.md), [`bitwiseCount`](bitwiseCount.md), and [`bitOr`](../../../functions/typed/b-2/bitOr.md).
