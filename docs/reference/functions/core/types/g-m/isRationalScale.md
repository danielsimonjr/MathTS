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

Whether a scale is a plain rational.

## Details

- `isRationalScale(s)` is `true` exactly when `s` carries no irrational factor — its `irrationals` map is empty.
- A product such as `pi/180` is not rational; a decimal literal, a ratio and every built-in unit scale that never cites π or ln 2 are.
- The test is exact: it reads the reduced fraction's power map, not a rounded double.

## Options

- None.

## Examples

### Basic Examples

```ts
isRationalScale(ratioExactScale(22, 7)); // => true
isRationalScale(divideExactScales(namedIrrationalScale('pi'), ratioExactScale(180))); // => false
```

## See Also

[`irrationalPower`](irrationalPower.md) reads a single exponent, and [`namedIrrationalScale`](../n-r/namedIrrationalScale.md) builds the scales this test rejects.
