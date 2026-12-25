# bin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/string.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/string.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bin(args_0: number): string
bin(args_0: number, args_1: number): string
bin(args_0: BigNumber): string
bin(args_0: BigNumber, args_1: number): string
bin(...args: unknown[]): string
```

**See Also:** [`format`](../f-1/format.md) · [`hex`](../h-3/hex.md) · [`oct`](../o/oct.md) · [`print`](../p-3/print.md)
<!-- END GENERATED -->

Format an integer as binary with a `0b` prefix; negative values use sign-magnitude.

## Details

- [`value`](../../../core/types/t-v/value.md) — Integer number, bigint, or `BigNumber`.
- Two's complement applies only with the optional `wordSize` argument.

## Examples

### Basic Examples

```ts
bin(255); // => '0b11111111'
bin(-5); // => '-0b101'
```

## See Also

[[`hex`](../h-3/hex.md)](../h-3/hex.md) and [[`oct`](../o/oct.md)](../o/oct.md) are the other bases.
