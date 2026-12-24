# setupRadiation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-model/radiation.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-model/radiation.ts)

**Surfaces:** functions export

**Usage**

```ts
setupRadiation(model: RadiationAttachableModel, options: PDERadiationInput): PDERadiationSettings
```

**See Also:** [`surfaceToSurfaceSettings`](surfaceToSurfaceSettings.md)
<!-- END GENERATED -->

Attaches thermal radiation settings to a physics model.

## Details

- `setupRadiation(model, options)` requires an `FEModel` or `PDEModel`; any other first argument throws `TypeError: setupRadiation: first argument must be an FEModel or PDEModel`.
- The options carry `Emissivity`, `AmbientTemperature` (Kelvin) and the surface-to-surface knobs of [`surfaceToSurfaceSettings`](surfaceToSurfaceSettings.md); the settings ride on the model for the radiation solve.
- The radiating surfaces come from `Edge`/`Face` IDs on the options, or from every boundary face of an attached `Geometry`; with neither, the call throws `setupRadiation: specify Edge or Face IDs (or attach Geometry to model)`.

## Examples

### Possible Issues

```ts
try {
  setupRadiation(null, {});
} catch (e) {
  e instanceof TypeError; // => true
}
```

## See Also

[`surfaceToSurfaceSettings`](surfaceToSurfaceSettings.md) validates the solver knobs, and [`femodel`](../e-f/femodel.md).
