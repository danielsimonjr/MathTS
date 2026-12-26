# isBigInt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/is.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/is.ts)

**Surfaces:** functions export

**Usage**

```ts
isBigInt(x: unknown): x is bigint
```

**See Also:** [`isArray`](isArray.md) · [`isBoolean`](isBoolean.md) · [`isDate`](isDate.md) · [`isFraction`](isFraction.md) · [`isFunction`](isFunction.md) · [`isNull`](isNull.md) · [`isObject`](isObject.md) · [`isRegExp`](../i-2/isRegExp.md)
<!-- END GENERATED -->

Test whether a value is a primitive `bigint`.

## Details

- The guard is a direct `typeof x === 'bigint'` test.
- Returns `false` for `number`, `BigNumber` and every other type without throwing.

## Examples

### Basic Examples

```ts
isBigInt(10n); // => true
isBigInt(10); // => false
```

### Scope

```ts
isBigInt(BigNumber.parse('10')); // => false
isBigInt(BigInt(10)); // => true
```

## See Also

[`isNumber`](../../../functions/shared/i/isNumber.md), [`isBigNumber`](../../factory-substrate/c-r/isBigNumber.md), and [`inexactNumberQ`](../../numeric/a-r/inexactNumberQ.md).
