# isObjectWrappingMap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/collections/map.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/collections/map.ts)

**Surfaces:** functions export · compat `create(all)`

**Usage**

```ts
isObjectWrappingMap(object: unknown): object is ObjectWrappingMap
```

<!-- END GENERATED -->

Test whether a value is an `ObjectWrappingMap`: a `Map` facade over a plain object.

## Details

- Requires the value to pass `isMap` and its `wrappedObject` property to be a plain object.
- Returns `false` for a bare `Map` and for any non-map value.
- The facade reads and writes through the safe-property helpers, so `Object` prototype keys stay inert.

## Examples

### Basic Examples

```ts
const data = { a: 1 };
const wrapped = new ObjectWrappingMap(data);
isObjectWrappingMap(wrapped); // => true
wrapped.set('a', 2);
data.a; // => 2
isObjectWrappingMap(new Map()); // => false
```

### Scope

```ts
isObjectWrappingMap({ a: 1 }); // => false
isObjectWrappingMap(null); // => false
```

## See Also

[`isMap`](../../type-guards/i-1/isMap.md), [`isPartitionedMap`](../../type-guards/i-1/isPartitionedMap.md), and [`isObject`](../../type-guards/i-1/isObject.md).
