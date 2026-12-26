# romInterface

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-solvers/craig-bampton.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-solvers/craig-bampton.ts)

**Surfaces:** functions export

**Usage**

```ts
romInterface(model: unknown, regionType: PDERegionTypeInput, regionID: number | readonly number[]): PDEROMInterface
```

<!-- END GENERATED -->

Reduced-order model interface for one structural region.

## Details

- `romInterface(model, regionType, regionID)` selects mesh nodes for a Craig–Bampton reduction. Pass an `FEMesh` directly or generate the model’s mesh before calling.
- Supply one region ID or a list of IDs. The returned `Nodes` array contains the sorted, unique node indices across the selected regions.
- A selection with no mesh nodes raises a `RangeError`.

## Examples

### Basic Examples

Collect the shared corner of two edges only once.

```ts
const model = femodel({ Geometry: { shape: 'rectangle', x: [0, 1], y: [0, 1] } });
model.generateMesh({ Hmax: 0.5 });
const joint = romInterface(model, 'Edge', [1, 2]);
joint.RegionID; // => [1, 2]
joint.Nodes.length > 0 && new Set(joint.Nodes).size === joint.Nodes.length; // => true
```

### Possible Issues

```ts
let rejected = false;
try {
  romInterface(null, 'Cell', 1);
} catch (e) {
  rejected = e instanceof TypeError;
}
rejected; // => true
```

## See Also

[`reducePDEModel`](reducePDEModel.md) writes the reduced model, and [`femodel`](../e-f/femodel.md).
