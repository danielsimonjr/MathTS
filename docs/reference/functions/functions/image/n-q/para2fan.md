# para2fan

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-transform/fan-beam.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-transform/fan-beam.ts)

**Surfaces:** functions export

**Usage**

```ts
para2fan(P: Image2D, D: number, options: Para2fanOptions = {}): FanProjections
```

**See Also:** [`fan2para`](../f/fan2para.md) · [`fanbeam`](../f/fanbeam.md) · [`ifanbeam`](../i-1/ifanbeam.md)
<!-- END GENERATED -->

Regrids parallel projections to fan-beam geometry (MATLAB `para2fan`).

## Details

- `para2fan(P, D, options?)` maps a parallel sinogram onto the fan-beam detector at source distance `D`; the result is `{ F, sensorPositions, rotationAngles }`.
- `options.parallelCoverage` (`'cycle'` (default) or `'halfcycle'`), `options.parallelSensorSpacing`, and the fan geometry options set the mapping.

## Examples

### Basic Examples

One rotation carries the fan sinogram.

```ts
para2fan(
  [
    [1, 1],
    [1, 1],
  ],
  20
).F.length; // => 1
```

## See Also

[`fan2para`](../f/fan2para.md) converts the other way, and [`fanbeam`](../f/fanbeam.md) samples directly in fan geometry.
