# numeric

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-01.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-01.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
numeric(value: unknown, outputType?: "number"): number
numeric(value: unknown, outputType: "bigint"): bigint
numeric(value: unknown, outputType: "BigNumber"): CoreBigNumber
numeric(value: unknown, outputType: "Fraction"): CoreFraction
numeric(value: unknown, outputType: string): number | bigint | CoreBigNumber | CoreFraction
```

**See Also:** [`acoth`](../a-c/acoth.md) · [`acsch`](../a-c/acsch.md) · [`addScalar`](../a-c/addScalar.md) · [`asech`](../a-c/asech.md) · [`clone`](../a-c/clone.md) · [`coth`](../a-c/coth.md) · [`csch`](../a-c/csch.md) · [`erf`](../d-h/erf.md)
<!-- END GENERATED -->

Convert a value to one of the numeric types, named by the caller.

## Details

- `numeric(value, outputType?)` without a type keeps the value numeric as-is; a named type (`'number'`, `'bigint'`, `'BigNumber'`, `'Fraction'`) dispatches the conversion of that type.
- The accepted input types are the numeric scalars, boolean and `null`; a collection converts element-wise.

## Examples

### Basic Examples

```ts
numeric(4.5); // => 4.5
numeric('5', 'bigint').toString(); // => "5"
```

## See Also

[`number`](number.md), [`bigint`](../a-c/bigint.md), [`bignumber`](../a-c/bignumber.md) and [`fraction`](../d-h/fraction.md) are the individual conversions this one dispatches to.
