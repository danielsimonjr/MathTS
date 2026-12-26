# isFraction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/is.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/is.ts)

**Surfaces:** functions export

**Usage**

```ts
isFraction(x: unknown): x is Fraction
```

**See Also:** [`isArray`](isArray.md) · [`isBigInt`](isBigInt.md) · [`isBoolean`](isBoolean.md) · [`isDate`](isDate.md) · [`isFunction`](isFunction.md) · [`isNull`](isNull.md) · [`isObject`](isObject.md) · [`isRegExp`](../i-2/isRegExp.md)
<!-- END GENERATED -->

Test whether a value is a native `Fraction`.

## Details

- True when `Object.getPrototypeOf(x).isFraction === true`, so the guard also accepts a `Fraction` that another instance built.
- `bigint`, rational `number` values and every non-object return `false`.
- Use `numeratorDenominator` when the reduced `bigint` pair is needed rather than the class.

## Examples

### Basic Examples

```ts
isFraction(new Fraction(1n, 2n)); // => true
```

### Scope

```ts
isFraction(0.5); // => false
isFraction({ numerator: 1n, denominator: 2n }); // => false
```

## See Also

[`isBigNumber`](../../factory-substrate/c-r/isBigNumber.md), [`isComplex`](../../../functions/shared/i/isComplex.md), and [`numeratorDenominator`](../../numeric/a-r/numeratorDenominator.md).
