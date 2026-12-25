# namedIrrationalScale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/exact-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/exact-scale.ts)

**Surfaces:** package root

**Usage**

```ts
namedIrrationalScale(name: IrrationalName): ExactScale
```

**See Also:** [`addExactScales`](../a-f/addExactScales.md) · [`binaryExactScale`](../a-f/binaryExactScale.md) · [`clearExactScaleNumberCache`](../a-f/clearExactScaleNumberCache.md) · [`decimalExactScale`](../a-f/decimalExactScale.md) · [`divideExactScales`](../a-f/divideExactScales.md) · [`exactScaleNumberCacheSize`](../a-f/exactScaleNumberCacheSize.md) · [`exactScaleOf`](../a-f/exactScaleOf.md) · [`exactScaleToNumber`](../a-f/exactScaleToNumber.md)
<!-- END GENERATED -->

A registered irrational itself, as an exact scale.

## Details

- `namedIrrationalScale(name)` returns the scale `1 x name^1` for a name of the irrational registry (`pi` and `ln2` today): the rational part is 1 and the irrational power carries the identity.
- The scale stays exact: `exactScaleToNumber` folds the registry digits in only at the final rounding.
- The returned object is frozen.

## Examples

### Basic Examples

```ts
irrationalPower(namedIrrationalScale('pi'), 'pi'); // => 1
exactScalesEqual(namedIrrationalScale('pi'), PI_EXACT_SCALE); // => true
isRationalScale(namedIrrationalScale('ln2')); // => false
```

## See Also

[`irrationalPower`](../g-l/irrationalPower.md) reads the power back out., [`namedExactScale`](namedExactScale.md) looks up a unit-table named scale., [`exactScaleToNumber`](../a-f/exactScaleToNumber.md) rounds the scale to a double..
