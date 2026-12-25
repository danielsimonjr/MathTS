# fanbeam

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/image/img-transform/fan-beam.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/image/img-transform/fan-beam.ts)

**Surfaces:** functions export

**Usage**

```ts
fanbeam(image: Image2D, D: number, options: FanbeamOptions = {}): FanProjections
```

**See Also:** [`fan2para`](fan2para.md) · [`ifanbeam`](../i-1/ifanbeam.md) · [`para2fan`](../n-q/para2fan.md)
<!-- END GENERATED -->

Fan-beam projection of an image (MATLAB `fanbeam`).

## Details

- `fanbeam(image, D, options?)` regrids the parallel [`radon`](../r/radon.md) projections into fan-beam geometry at source distance `D`, sweeping `options.fanRotationIncrement` degrees (default `1`) over 180 degrees; the result is `{ F, sensorPositions, rotationAngles }`.
- `options.fanSensorGeometry` (`'line'` (default) or `'arc'`) and the spacing options set the detector sampling.

## Examples

### Basic Examples

The sinogram matrix holds one row per rotation.

```ts
fanbeam(
  [
    [1, 1],
    [1, 1],
  ],
  20
).F.length; // => 17
```

## See Also

[`ifanbeam`](../i-1/ifanbeam.md) reconstructs from `F`, and [`fan2para`](../f/fan2para.md) regrids back to parallel geometry.
