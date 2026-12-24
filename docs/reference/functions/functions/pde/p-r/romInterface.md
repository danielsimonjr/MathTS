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

- `romInterface(model, regionType, regionID)` builds a `PDEROMInterface` over the listed region of a structural model, the handle `reducePDEModel` uses for the Craig–Bampton component-mode synthesis.
- The interface fixes the region's interior degrees of freedom and exposes the reduced matrices to the caller.

## Examples

```ts
try {
  romInterface(null, 'Cell', 1);
} catch (e) {
  e instanceof TypeError; // => true
}
```

## See Also

[`reducePDEModel`](reducePDEModel.md) writes the reduced model, and [`femodel`](../e-f/femodel.md).
