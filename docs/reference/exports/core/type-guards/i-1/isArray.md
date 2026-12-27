# isArray

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/is.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/is.ts)

**Surfaces:** functions export

**Usage**

```ts
isArray(arg: any) => arg is any[]
```

**See Also:** [`isBigInt`](isBigInt.md) · [`isBoolean`](isBoolean.md) · [`isDate`](isDate.md) · [`isFraction`](isFraction.md) · [`isFunction`](isFunction.md) · [`isNull`](isNull.md) · [`isObject`](isObject.md) · [`isRegExp`](../i-2/isRegExp.md)
<!-- END GENERATED -->

Test whether a value is a JavaScript array.

## Details

- The guard is `Array.isArray` itself, so it also returns `true` across realm boundaries.
- Typed arrays, `Map` and plain objects return `false`.

## Examples

### Basic Examples

```ts
isArray([1, 2, 3]); // => true
isArray([]); // => true
```

### Scope

```ts
isArray('abc'); // => false
isArray(new Float64Array(2)); // => false
```

## See Also

[`isObject`](isObject.md), [`isMap`](isMap.md), and [`inexactNumberQ`](../../numeric/a-r/inexactNumberQ.md).
