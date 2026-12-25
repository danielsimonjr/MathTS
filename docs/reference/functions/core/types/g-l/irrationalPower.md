# irrationalPower

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/types/unit/exact-scale.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/types/unit/exact-scale.ts)

**Surfaces:** package root

**Usage**

```ts
irrationalPower(s: ExactScale, name: IrrationalName): number
```

**See Also:** [`addExactScales`](../a-f/addExactScales.md) · [`binaryExactScale`](../a-f/binaryExactScale.md) · [`clearExactScaleNumberCache`](../a-f/clearExactScaleNumberCache.md) · [`decimalExactScale`](../a-f/decimalExactScale.md) · [`divideExactScales`](../a-f/divideExactScales.md) · [`exactScaleNumberCacheSize`](../a-f/exactScaleNumberCacheSize.md) · [`exactScaleOf`](../a-f/exactScaleOf.md) · [`exactScaleToNumber`](../a-f/exactScaleToNumber.md)
<!-- END GENERATED -->

The power of one named irrational in a scale.

## Details

- `irrationalPower(s, name)` returns the integer power of `name` in `s.irrationals`, or 0 when the scale carries none.
- The names come from the registered irrationals (`pi` and `ln2` today); a name outside the registry reads the absent power 0.

## Examples

### Basic Examples

```ts
irrationalPower(readUnitScale('pi'), 'pi'); // => 1
irrationalPower(readUnitScale('pi/180'), 'pi'); // => 1
irrationalPower(ratioExactScale(22, 7), 'ln2'); // => 0
```

## See Also

[`namedIrrationalScale`](../m-q/namedIrrationalScale.md) builds a pure irrational scale., [`isRationalScale`](isRationalScale.md) tests whether every power is absent., [`exactScaleToNumber`](../a-f/exactScaleToNumber.md) folds the powers through the registry digits..
