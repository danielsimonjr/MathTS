# materialProperties

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-model/fe-descriptors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-model/fe-descriptors.ts)

**Surfaces:** functions export

**Usage**

```ts
materialProperties(options: PDEMaterialPropertiesInput): PDEMaterialProperties
```

**See Also:** [`cellIC`](../a-d/cellIC.md) · [`cellLoad`](../a-d/cellLoad.md) · [`edgeBC`](../e-f/edgeBC.md) · [`edgeIC`](../e-f/edgeIC.md) · [`edgeLoad`](../e-f/edgeLoad.md) · [`faceBC`](../e-f/faceBC.md) · [`faceIC`](../e-f/faceIC.md) · [`faceLoad`](../e-f/faceLoad.md)
<!-- END GENERATED -->

Validated material properties descriptor for a physics model (MATLAB `materialProperties`).

## Details

- Returns a descriptor with `kind: 'MaterialProperties'`; any of the physics fields may be set: `ThermalConductivity`, `MassDensity`, `SpecificHeat`, `YoungsModulus`, `PoissonsRatio`, `PlaneType`, `CTE`, `RelativePermittivity`, `VacuumPermittivity` (default `8.8541878128e-12`), `RelativePermeability` and `ElectricConductivity`.
- `PlaneType` defaults to `'planeStress'`; a numeric positive field (`ThermalConductivity`, `MassDensity`, `SpecificHeat`, `RelativePermittivity`, `ElectricConductivity`, `VacuumPermittivity`) must be `> 0`.
- `YoungsModulus` must be a positive number and `PoissonsRatio` must lie in `(-1, 0.5)`; violations throw `RangeError`.
- `options.Face` (2-D) or `options.Cell` (3-D) scopes the descriptor to subdomain IDs; the default scope is `All` with `RegionID: []`.

## Examples

### Basic Examples

```ts
const d = materialProperties({ ThermalConductivity: 1 });
d.kind; // => 'MaterialProperties'
d.PlaneType; // => 'planeStress'
```

### Possible Issues

```ts
let rejected = false;
try {
  materialProperties({ PoissonsRatio: 0.7 });
} catch (e) {
  rejected = e instanceof RangeError;
}
rejected; // => true
```

## See Also

[`femodel`](../e-f/femodel.md) carries the descriptor on construction, and [`setupRadiation`](../s-w/setupRadiation.md) adds the radiative boundary heat exchange.
