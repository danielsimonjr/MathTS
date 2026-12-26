# isString

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/is.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/is.ts)

**Surfaces:** functions export

**Usage**

```ts
isString(x: unknown): x is string
```

**See Also:** [`isArray`](../i-1/isArray.md) · [`isBigInt`](../i-1/isBigInt.md) · [`isBoolean`](../i-1/isBoolean.md) · [`isDate`](../i-1/isDate.md) · [`isFraction`](../i-1/isFraction.md) · [`isFunction`](../i-1/isFunction.md) · [`isNull`](../i-1/isNull.md) · [`isObject`](../i-1/isObject.md)
<!-- END GENERATED -->

Test whether a value is a primitive string.

## Details

- The guard is a direct `typeof x === 'string'` test.
- Returns `false` for `String` objects (`typeof` is `"object"`) without throwing.

## Examples

### Basic Examples

```ts
isString('hello'); // => true
isString(''); // => true
```

### Scope

```ts
isString(new String('hello')); // => false
isString(5); // => false
```

## See Also

[`isNumber`](../../../functions/shared/i/isNumber.md), [`isBoolean`](../i-1/isBoolean.md), and [`isObject`](../i-1/isObject.md).
