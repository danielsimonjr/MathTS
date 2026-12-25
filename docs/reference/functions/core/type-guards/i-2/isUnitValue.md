# isUnitValue

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/is.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/is.ts)

**Surfaces:** package root

**Usage**

```ts
isUnitValue(x: unknown): x is Unit
```

**See Also:** [`isArray`](../i-1/isArray.md) · [`isBigInt`](../i-1/isBigInt.md) · [`isBoolean`](../i-1/isBoolean.md) · [`isDate`](../i-1/isDate.md) · [`isFraction`](../i-1/isFraction.md) · [`isFunction`](../i-1/isFunction.md) · [`isNull`](../i-1/isNull.md) · [`isObject`](../i-1/isObject.md)
<!-- END GENERATED -->

Test whether a value is a unit value.

## Details

- `isUnitValue(x)` is the public spelling of the duck-typed `isUnit` guard (the core entry point re-exports `isUnit as isUnitValue`), so unit code can read like a value test while the guard itself stays an `is`-check.
- The guard checks the `isUnit` flag through the constructor prototype rather than `instanceof`, so a `Unit` built by another copy of the package answers true, while a fake plain object with an `isUnit` property does not.
- Type-only values: the test classifies values, and numbers, strings and `null` answer false.

## Examples

### Basic Examples

```ts
isUnitValue(new Unit(1, 'm')); // => true
isUnitValue(5); // => false
isUnitValue('m'); // => false
```
