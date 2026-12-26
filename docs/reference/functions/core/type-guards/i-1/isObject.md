# isObject

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/is.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/is.ts)

**Surfaces:** functions export

**Usage**

```ts
isObject(x: unknown): x is Record<string, unknown>
```

**See Also:** [`isArray`](isArray.md) · [`isBigInt`](isBigInt.md) · [`isBoolean`](isBoolean.md) · [`isDate`](isDate.md) · [`isFraction`](isFraction.md) · [`isFunction`](isFunction.md) · [`isNull`](isNull.md) · [`isRegExp`](../i-2/isRegExp.md)
<!-- END GENERATED -->

Test whether a value is a plain object.

## Details

- `true` when the constructor of the value is `Object`, excluding `Complex` and `Fraction` values explicitly.
- Arrays, `Map`, `Date`, `RegExp` and class instances return `false` because their constructor is not `Object`.
- `null` and primitives return `false` without throwing.

## Examples

### Basic Examples

```ts
isObject({ a: 1 }); // => true
isObject([1, 2]); // => false
```

### Scope

```ts
isObject(null); // => false
isObject(2.5); // => false
```

### Possible Issues

- The root core surface binds `isObject` to the broader typed-function check (`typeof x === 'object' && x !== null && !Array.isArray(x)`), which accepts `Date`, `Map` and `Fraction` values. Use the `/internal` surface for the strict constructor check that this page describes.

## See Also

[`isArray`](isArray.md), [`isMap`](isMap.md), and [`isDate`](isDate.md).
