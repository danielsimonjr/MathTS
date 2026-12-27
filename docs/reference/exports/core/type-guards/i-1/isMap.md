# isMap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/type-guards/shared.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/type-guards/shared.ts)

**Surfaces:** functions export

**Usage**

```ts
isMap(object: unknown): object is Map<unknown, unknown>
```

<!-- END GENERATED -->

Test whether a value is a `Map` or a map-like facade.

## Details

- `true` for a real `Map` (`instanceof Map`) and, without `instanceof`, for any object that carries `set`, `get`, `keys` and `has` functions, so `ObjectWrappingMap` and `PartitionedMap` pass.
- A `DenseMatrix` and every plain object without the four methods return `false`.
- The duck-typing branch keeps the guard honest for `Map` facades that another instance built.

## Examples

### Basic Examples

```ts
isMap(new Map()); // => true
```

### Scope

```ts
isMap(new ObjectWrappingMap({ a: 1 })); // => true
isMap({ set: 1, get: 1, keys: 1, has: 1 }); // => false
isMap({}); // => false
```

## See Also

[`isObject`](isObject.md), [`isObjectWrappingMap`](../../collections/i/isObjectWrappingMap.md), and [`isPartitionedMap`](isPartitionedMap.md).
