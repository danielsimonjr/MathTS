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

- `setupRadiation(model, options)` returns the radiation settings and stores them on `model.RadiationSettings`.
- Select surfaces with `Edge` or `Face` IDs. With no selection, the function uses all edges of an attached 2-D geometry or all faces of a 3-D geometry. A model without geometry needs an explicit selection.

## Options

- `Emissivity` accepts one value in `(0, 1]` for all surfaces or one value per surface. The default is `1`.
- `ViewFactors` supplies a square matrix with one row and column per surface. `OpenToAmbient` defaults to `true`.

## Examples

### Basic Examples

Set the same emissivity for two edges.

```ts
const model = femodel();
const settings = setupRadiation(model, { Edge: [1, 3], Emissivity: 0.8 });
settings.Emissivity; // => [0.8, 0.8]
model.RadiationSettings === settings; // => true
```

### Possible Issues

```ts
let rejected = false;
try {
  setupRadiation(null, {});
} catch (e) {
  rejected = e instanceof TypeError;
}
rejected; // => true
```

## See Also

[`surfaceToSurfaceSettings`](surfaceToSurfaceSettings.md) validates the solver settings, and [`femodel`](../e-f/femodel.md) creates the model.
