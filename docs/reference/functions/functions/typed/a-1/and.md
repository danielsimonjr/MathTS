# and

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/logical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/logical.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
and(args_0: number, args_1: number): boolean
and(args_0: bigint, args_1: bigint): boolean
and(args_0: BigNumber, args_1: BigNumber): boolean
and(args_0: Complex, args_1: Complex): boolean
and(args_0: Fraction, args_1: Fraction): boolean
and(args_0: Fraction, args_1: number): boolean
and(args_0: number, args_1: Fraction): boolean
and(...args: unknown[]): boolean | SymValue
```

**See Also:** [`not`](../n-1/not.md) · [`nullish`](../n-1/nullish.md) · [`or`](../o/or.md) · [`xnor`](../w-z/xnor.md) · [`xor`](../w-z/xor.md)
<!-- END GENERATED -->

Logical AND, variadic; symbolic operands build a symbolic conjunction.

## Details

- `...args` — Numbers, bigints, `Complex` (`Fraction`), symbolic values, arrays, or matrices.
- Falsy values are `0`, `NaN`, `0n`, zero `Complex`, zero-numerator `Fraction`, and falsy unit values.

## Examples

### Basic Examples

```ts
and(1, 2); // => true
and(0, 2); // => false
```

## See Also

[[`or`](../o/or.md)](../o/or.md) and [[`xor`](../w-z/xor.md)](../w-z/xor.md) are the other gates, [[`not`](../n-1/not.md)](../n-1/not.md) negates.
