# isRegExp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/is.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/is.ts)

**Surfaces:** functions export

**Usage**

```ts
isRegExp(x: unknown): x is RegExp
```

**See Also:** [`isArray`](../i-1/isArray.md) · [`isBigInt`](../i-1/isBigInt.md) · [`isBoolean`](../i-1/isBoolean.md) · [`isDate`](../i-1/isDate.md) · [`isFraction`](../i-1/isFraction.md) · [`isFunction`](../i-1/isFunction.md) · [`isNull`](../i-1/isNull.md) · [`isObject`](../i-1/isObject.md)
<!-- END GENERATED -->

Test whether a value is a regular expression.

## Details

- The guard is an `instanceof RegExp` test.
- Returns `false` for pattern strings without throwing.

## Examples

### Basic Examples

```ts
isRegExp(/a.b/); // => true
```

### Scope

```ts
isRegExp('a.b'); // => false
isRegExp(new RegExp('a.b')); // => true
```

## See Also

[`isString`](isString.md), [`isDate`](../i-1/isDate.md), and [`isObject`](../i-1/isObject.md).
