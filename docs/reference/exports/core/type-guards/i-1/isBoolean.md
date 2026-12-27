# isBoolean

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/is.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/is.ts)

**Surfaces:** functions export

**Usage**

```ts
isBoolean(x: unknown): x is boolean
```

**See Also:** [`isArray`](isArray.md) · [`isBigInt`](isBigInt.md) · [`isDate`](isDate.md) · [`isFraction`](isFraction.md) · [`isFunction`](isFunction.md) · [`isNull`](isNull.md) · [`isObject`](isObject.md) · [`isRegExp`](../i-2/isRegExp.md)
<!-- END GENERATED -->

Test whether a value is a primitive boolean.

## Details

- The guard is a direct `typeof x === 'boolean'` test.
- Returns `false` for the truthy values `1` and `'true'` without throwing.

## Examples

### Basic Examples

```ts
isBoolean(true); // => true
isBoolean(false); // => true
```

### Scope

```ts
isBoolean(1); // => false
isBoolean('true'); // => false
```

## See Also

[`isNumber`](../../../functions/shared/i/isNumber.md), [`isString`](../i-2/isString.md), and [`isNull`](isNull.md).
