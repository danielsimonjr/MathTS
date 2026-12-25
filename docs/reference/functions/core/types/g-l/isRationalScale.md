# isRationalScale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/exact-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/exact-scale.ts)

**Surfaces:** package root

**Usage**

```ts
isRationalScale(s: ExactScale): boolean
```

**See Also:** [`addExactScales`](../a-f/addExactScales.md) · [`binaryExactScale`](../a-f/binaryExactScale.md) · [`clearExactScaleNumberCache`](../a-f/clearExactScaleNumberCache.md) · [`decimalExactScale`](../a-f/decimalExactScale.md) · [`divideExactScales`](../a-f/divideExactScales.md) · [`exactScaleNumberCacheSize`](../a-f/exactScaleNumberCacheSize.md) · [`exactScaleOf`](../a-f/exactScaleOf.md) · [`exactScaleToNumber`](../a-f/exactScaleToNumber.md)
<!-- END GENERATED -->

Whether an exact scale carries no irrational factor.

## Details

- `isRationalScale(s)` is true when `s.irrationals` is empty, so the scale is the plain rational `num/den`.
- A scale naming `pi` or `ln2` answers false, whatever its rational part.

## Examples

### Basic Examples

```ts
isRationalScale(ratioExactScale(22, 7)); // => true
isRationalScale(namedIrrationalScale('pi')); // => false
```

## See Also

[`irrationalPower`](irrationalPower.md) reads one power of a scale., [`namedIrrationalScale`](../m-q/namedIrrationalScale.md) builds a pure irrational scale..
