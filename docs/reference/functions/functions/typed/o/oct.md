# oct

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/string.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/string.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
oct(args_0: number): string
oct(args_0: number, args_1: number): string
oct(args_0: BigNumber): string
oct(args_0: BigNumber, args_1: number): string
oct(...args: unknown[]): string
```

**See Also:** [`bin`](../b-1/bin.md) · [`format`](../f-1/format.md) · [`hex`](../h-3/hex.md) · [`print`](../p-3/print.md)
<!-- END GENERATED -->

Format an integer as octal with a `0o` prefix; negative values use sign-magnitude.

## Details

- [`value`](../../../core/types/t-v/value.md) — Integer number, bigint, or `BigNumber`.
- `wordSize` — Optional bit width formatting as signed two's complement.

## Examples

### Basic Examples

```ts
oct(8); // => '0o10'
oct(-8); // => '-0o10'
```

## See Also

[[`bin`](../b-1/bin.md)](../b-1/bin.md) and [[`hex`](../h-3/hex.md)](../h-3/hex.md).
