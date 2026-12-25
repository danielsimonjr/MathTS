# fan2para

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-transform/fan-beam.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-transform/fan-beam.ts)

**Surfaces:** functions export

**Usage**

```ts
fan2para(F: Image2D, D: number, options: Fan2paraOptions = {}): ParallelProjections
```

**See Also:** [`fanbeam`](fanbeam.md) · [`ifanbeam`](../i-1/ifanbeam.md) · [`para2fan`](../n-q/para2fan.md)
<!-- END GENERATED -->

Regrids fan-beam projections to parallel geometry (MATLAB `fan2para`).

## Details

- `fan2para(F, D, options?)` maps a fan-beam sinogram at source distance `D` onto the parallel detector grid; the result is `{ P, sensorPositions, rotationAngles }`.
- `options.fanCoverage` (`'cycle'` (default) or `'minimal'`), `options.parallelSensorSpacing`, and the fan geometry options set the mapping.

## Examples

### Basic Examples

The parallel sinogram regrids to its own detector row count.

```ts
fan2para(
  fanbeam(
    [
      [1, 1],
      [1, 1],
    ],
    20
  ).F,
  20
).P.length; // => 15
```

## See Also

[`para2fan`](../n-q/para2fan.md) converts the other way, and [`ifanbeam`](../i-1/ifanbeam.md) uses this conversion before back-projection.
