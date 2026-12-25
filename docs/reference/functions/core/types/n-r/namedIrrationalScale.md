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

One named irrational as a scale.

## Details

- `namedIrrationalScale(name)` returns the scale whose only factor is `name` — `namedIrrationalScale('pi')` is the scale π, with `num = den = 1` and the irrational map `{ pi: 1 }`.
- The names are the two entries of the registry `NAMED_IRRATIONALS`: `pi` and `ln2`, each carried as a decimal truncated to 120 places, so the rounding of a scale happens once, at the end.
- The values are taken as algebraically independent over the rationals, so scales with different irrational powers never compare equal or add.

## Options

- None.

## Examples

### Basic Examples

```ts
formatExactScale(namedIrrationalScale('pi')); // => '1*pi'
formatExactScale(namedIrrationalScale('ln2')); // => '1*ln2'
```

## See Also

[`irrationalPower`](../g-m/irrationalPower.md) reads the exponent back, and [`exactScaleToNumber`](../a-f/exactScaleToNumber.md) rounds the scale to one double.
