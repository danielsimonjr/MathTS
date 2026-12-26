# isNull

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/is.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/is.ts)

**Surfaces:** functions export

**Usage**

```ts
isNull(x: unknown): x is null
```

**See Also:** [`isArray`](isArray.md) · [`isBigInt`](isBigInt.md) · [`isBoolean`](isBoolean.md) · [`isDate`](isDate.md) · [`isFraction`](isFraction.md) · [`isFunction`](isFunction.md) · [`isObject`](isObject.md) · [`isRegExp`](../i-2/isRegExp.md)
<!-- END GENERATED -->

Test whether a value is exactly `null`.

## Details

- The guard is a direct `x === null` test.
- `0`, `''` and `undefined` return `false`.

## Examples

### Basic Examples

```ts
isNull(null); // => true
```

### Scope

```ts
isNull(0); // => false
isNull(undefined); // => false
```

## See Also

[`isUndefined`](../i-2/isUndefined.md), [`isBoolean`](isBoolean.md), and [`isString`](../i-2/isString.md).
