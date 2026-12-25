# not

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/logical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/logical.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
not(args_0: number): boolean
not(args_0: bigint): boolean
not(args_0: Complex): boolean
not(args_0: BigNumber): boolean
not(args_0: Fraction): boolean
not(...args: unknown[]): unknown
```

**See Also:** [`and`](../a-1/and.md) · [`nullish`](nullish.md) · [`or`](../o/or.md) · [`xnor`](../w-z/xnor.md) · [`xor`](../w-z/xor.md)
<!-- END GENERATED -->

Logical negation under the MathTS truthiness rules.

## Details

- `x` — Number, bigint, `BigNumber`, `Fraction`, `Complex`, `Unit`, array, or matrix.

## Examples

### Basic Examples

```ts
not(2); // => false
not(0); // => true
```

## See Also

[[`and`](../a-1/and.md)](../a-1/and.md), [[`or`](../o/or.md)](../o/or.md), [[`xor`](../w-z/xor.md)](../w-z/xor.md).
