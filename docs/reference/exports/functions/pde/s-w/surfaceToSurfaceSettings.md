# surfaceToSurfaceSettings

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-model/radiation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-model/radiation.ts)

**Surfaces:** functions export

**Usage**

```ts
surfaceToSurfaceSettings(options?: PDESurfaceToSurfaceInput): PDESurfaceToSurfaceSettings
```

**See Also:** [`setupRadiation`](setupRadiation.md)
<!-- END GENERATED -->

Surface-to-surface thermal radiation settings descriptor.

## Details

- `surfaceToSurfaceSettings(options?)` validates and returns the radiation solver settings: `AmbientTemperature` (Kelvin, default `300`), `ViewFactorTolerance` (default `1e-4`), `MaxIterations` (default `50`), `RelativeTolerance` (default `1e-6`) and the hemicube/quadrature resolution (default `16`).
- View factors use Hottel crossed-strings in 2-D and area-weighted enclosure reciprocity factors in 3-D; the SI Stefan-Boltzmann constant used by the radiation solve is exported as `STEFAN_BOLTZMANN_SI` (`5.670374419e-8`).

## Examples

### Basic Examples

```ts
const s = surfaceToSurfaceSettings();
s.AmbientTemperature; // => 300
s.MaxIterations; // => 50
```

## See Also

[`setupRadiation`](setupRadiation.md) attaches the settings to a model.
