# xor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/logical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/logical.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
xor(args_0: number, args_1: number): boolean
xor(args_0: bigint, args_1: bigint): boolean
xor(args_0: BigNumber, args_1: BigNumber): boolean
xor(args_0: Complex, args_1: Complex): boolean
xor(args_0: Fraction, args_1: Fraction): boolean
xor(args_0: Fraction, args_1: number): boolean
xor(args_0: number, args_1: Fraction): boolean
xor(...args: unknown[]): boolean | SymValue
```

**See Also:** [`and`](../a-1/and.md) · [`not`](../n-1/not.md) · [`nullish`](../n-1/nullish.md) · [`or`](../o/or.md) · [`xnor`](xnor.md)
<!-- END GENERATED -->

Logical exclusive OR, variadic; true when exactly an odd count of truthy operands.

## Details

- `...args` — Same types as [`and`](../a-1/and.md).

## Examples

### Basic Examples

```ts
xor(1, 0); // => true
xor(1, 2); // => false
```

## See Also

[[`xnor`](xnor.md)](xnor.md) is the negation.
