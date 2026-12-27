# isFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/is.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/is.ts)

**Surfaces:** functions export

**Usage**

```ts
isFunction(x: unknown): x is (...args: unknown[]) => unknown
```

**See Also:** [`isArray`](isArray.md) · [`isBigInt`](isBigInt.md) · [`isBoolean`](isBoolean.md) · [`isDate`](isDate.md) · [`isFraction`](isFraction.md) · [`isNull`](isNull.md) · [`isObject`](isObject.md) · [`isRegExp`](../i-2/isRegExp.md)
<!-- END GENERATED -->

Test whether a value is a callable function.

## Details

- The guard is a direct `typeof x === 'function'` test.
- Classes return `true`; objects with a call signature copied onto them return `false`.

## Examples

### Basic Examples

```ts
isFunction(() => 1); // => true
```

### Scope

```ts
isFunction(isObject); // => true
isFunction({}); // => false
```

## See Also

[`isObject`](isObject.md), [`isMap`](isMap.md), and [`isNode`](isNode.md).
