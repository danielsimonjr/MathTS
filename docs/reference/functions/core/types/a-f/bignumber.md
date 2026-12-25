# bignumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/bignumber/bignumber.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/bignumber/bignumber.ts)

**Surfaces:** package root

**Usage**

```ts
bignumber(value?: number | string | bigint | BigNumber): BigNumber
```

**See Also:** [`isBigNumber`](../g-l/isBigNumber.md)
<!-- END GENERATED -->

Create a `BigNumber` from a number, string, bigint, or BigNumber value.

## Details

- `bignumber(value?)` dispatches exactly like `BigNumber.from`: a BigNumber value passes through unchanged, a string is read digit for digit, a bigint is used as-is, and a non-safe-integer number is read through `String(n)`, which preserves the decimal the float was written as (`0.1` stays `0.1`, not the binary expansion).
- Called with no argument it returns 0.
- A value of any other type throws `TypeError`.

## Examples

### Basic Examples

```ts
bignumber('1.234567890123456789').toString(); // => "1.234567890123456789"
bignumber(0.1).toString(); // => "0.1"
```

## See Also

[`isBigNumber`](../g-l/isBigNumber.md) tests a value..
