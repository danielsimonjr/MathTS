# or

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/logical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/logical.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
or(args_0: number, args_1: number): boolean
or(args_0: bigint, args_1: bigint): boolean
or(args_0: BigNumber, args_1: BigNumber): boolean
or(args_0: Complex, args_1: Complex): boolean
or(args_0: Fraction, args_1: Fraction): boolean
or(args_0: Fraction, args_1: number): boolean
or(args_0: number, args_1: Fraction): boolean
or(...args: unknown[]): boolean | SymValue
```

**See Also:** [`and`](../a-1/and.md) · [`not`](../n-1/not.md) · [`nullish`](../n-1/nullish.md) · [`xnor`](../w-z/xnor.md) · [`xor`](../w-z/xor.md)
<!-- END GENERATED -->

Logical OR, variadic; symbolic operands build a symbolic disjunction.

## Details

- `...args` — Same types as [`and`](../a-1/and.md).

## Examples

### Basic Examples

```ts
or(0, 2); // => true
or(0, 0); // => false
```

## See Also

[[`and`](../a-1/and.md)](../a-1/and.md) and [[`xor`](../w-z/xor.md)](../w-z/xor.md).
