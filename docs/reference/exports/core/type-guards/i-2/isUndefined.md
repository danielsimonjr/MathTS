# isUndefined

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/is.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/is.ts)

**Surfaces:** functions export

**Usage**

```ts
isUndefined(x: unknown): x is undefined
```

**See Also:** [`isArray`](../i-1/isArray.md) · [`isBigInt`](../i-1/isBigInt.md) · [`isBoolean`](../i-1/isBoolean.md) · [`isDate`](../i-1/isDate.md) · [`isFraction`](../i-1/isFraction.md) · [`isFunction`](../i-1/isFunction.md) · [`isNull`](../i-1/isNull.md) · [`isObject`](../i-1/isObject.md)
<!-- END GENERATED -->

Test whether a value is exactly `undefined`.

## Details

- The guard is a direct `x === undefined` test.
- `null`, `0` and missing results return `false`.

## Examples

### Basic Examples

```ts
isUndefined(undefined); // => true
```

### Scope

```ts
isUndefined(null); // => false
isUndefined(0); // => false
```

## See Also

[`isNull`](../i-1/isNull.md), [`isBoolean`](../i-1/isBoolean.md), and [`isString`](isString.md).
