# hex

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/string.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/string.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
hex(args_0: number): string
hex(args_0: number, args_1: number): string
hex(args_0: BigNumber): string
hex(args_0: BigNumber, args_1: number): string
hex(...args: unknown[]): string
```

**See Also:** [`bin`](../b-1/bin.md) · [`format`](../f-1/format.md) · [`oct`](../o/oct.md) · [`print`](../p-3/print.md)
<!-- END GENERATED -->

Format an integer as hexadecimal with a `0x` prefix; negative values use sign-magnitude.

## Details

- [`value`](../../../core/types/t-v/value.md) — Integer number, bigint, or `BigNumber`.
- `wordSize` — Optional bit width formatting as signed two's complement.

## Examples

### Basic Examples

```ts
hex(255); // => '0xff'
hex(-5); // => '-0x5'
```

## See Also

[[`bin`](../b-1/bin.md)](../b-1/bin.md) and [[`oct`](../o/oct.md)](../o/oct.md).
