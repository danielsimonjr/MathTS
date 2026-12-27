# isDate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/is.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/is.ts)

**Surfaces:** functions export

**Usage**

```ts
isDate(x: unknown): x is Date
```

**See Also:** [`isArray`](isArray.md) · [`isBigInt`](isBigInt.md) · [`isBoolean`](isBoolean.md) · [`isFraction`](isFraction.md) · [`isFunction`](isFunction.md) · [`isNull`](isNull.md) · [`isObject`](isObject.md) · [`isRegExp`](../i-2/isRegExp.md)
<!-- END GENERATED -->

Test whether a value is a `Date`.

## Details

- The guard is an `instanceof Date` test.
- Returns `false` for timestamps given as `number` or `string` values without throwing.

## Examples

### Basic Examples

```ts
isDate(new Date()); // => true
```

### Scope

```ts
isDate(Number(new Date())); // => false
isDate({}); // => false
```

## See Also

[`isObject`](isObject.md), [`isRegExp`](../i-2/isRegExp.md), and [`isFunction`](isFunction.md).
