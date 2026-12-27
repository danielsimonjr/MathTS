# isUnit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/factory-substrate/predicates/factory-guards.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/factory-substrate/predicates/factory-guards.ts)

**Surfaces:** functions export

**Usage**

```ts
isUnit(x: unknown): x is Unit
```

**See Also:** [`isBigNumber`](isBigNumber.md) · [`isIndex`](isIndex.md) · [`isRange`](isRange.md)
<!-- END GENERATED -->

Test whether a value is a `Unit`.

## Details

- True when `isUnit === true` on the constructor prototype of the value. A plain object with the flag returns `false`, so fake instances cannot pass the factory guards.
- Because the check is duck-typing by prototype flag rather than `instanceof`, a `Unit` that another instance built also passes.
- Returns `false` for non-objects and for `null` without throwing.

## Examples

### Basic Examples

```ts
isUnit(new Unit(5, 'm')); // => true
isUnit(5); // => false
```

### Scope

```ts
isUnit(Quantity(2, 'km')); // => true
isUnit('5 m'); // => false
```

## See Also

[`Quantity`](../../types/n-r/Quantity.md), [`unitInfo`](../../types/s-v/unitInfo.md), and [`isBigNumber`](isBigNumber.md).
