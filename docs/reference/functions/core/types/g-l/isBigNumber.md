# isBigNumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/bignumber/bignumber.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/bignumber/bignumber.ts)

**Surfaces:** compat `create(all)`

**Usage**

```ts
isBigNumber(value: unknown): value is BigNumber
```

**See Also:** [`bignumber`](../a-f/bignumber.md)
<!-- END GENERATED -->

Test whether a value is a `BigNumber`.

## Details

- `isBigNumber(value)` is an `instanceof` test first and reads a prototype brand second, so a value of a second copy of the package answers true as well.
- Numbers, `Fraction` and `Complex` values answer false.

## Examples

### Basic Examples

```ts
isBigNumber(bignumber(1)); // => true
isBigNumber(1); // => false
isBigNumber(new Fraction(1, 2)); // => false
```

## See Also

[`bignumber`](../../../functions/factories/a-c/bignumber.md) creates the values this guard tests..
