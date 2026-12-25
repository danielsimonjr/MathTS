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

- `irrationalPower(s, name)` returns the integer exponent of `name` (`pi`, `ln2`) in `s`, and `0` when the name is absent.
- The exponent is nonzero only for a scale that carries the irrational — a product such as `pi/180` carries `pi` with power 1.
- Combined with `formatExactScale`, it reads back what a scale holds without rounding anything.

## Options

- None.

## Examples

### Basic Examples

```ts
irrationalPower(divideExactScales(namedIrrationalScale('pi'), ratioExactScale(180)), 'pi'); // => 1
irrationalPower(ratioExactScale(22, 7), 'pi'); // => 0
```

## See Also

[`namedIrrationalScale`](../m-q/namedIrrationalScale.md) builds a single-irrational scale, and [`formatExactScale`](../a-f/formatExactScale.md) prints the whole power map.
