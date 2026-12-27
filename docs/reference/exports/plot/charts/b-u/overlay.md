# overlay

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-plot`](https://www.npmjs.com/package/@danielsimonjr/mathts-plot)

**Source:** [`plot/src/charts/overlay.ts`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/charts/overlay.ts)

**Surfaces:** package root

**Usage**

```ts
overlay(layers: Layer2D[], opts?: PlotOptions): string
```

<!-- END GENERATED -->

Several 2-D layers of any mark-type mix on shared auto-scaled axes.

## Details

- `overlay(layers, opts?)` draws every `Layer2D` of the list through the same rendering core as the single-mark functions ([`line`](line.md), [`scatter`](scatter.md), [`bar`](bar.md), [`area`](../../../geometry/shapes/a-n/area.md), [`step`](../../../functions/control/s-1/step.md), [`errorbar`](errorbar.md) and [`quiver`](quiver.md)), so all layers share one pair of auto-scaled axes.
- A layer carries `type` (one of the seven mark types), `y`, an optional `x`, the mark data `yerr`, `u`, `v`, and per-layer `label` and `color` overrides.
- Empty input (no layer with a finite y-value) renders the shared empty-data chart, which prints `no data`.
- The output is SVG text (default) or TikZ (`format: 'tikz'`).

## Examples

### Basic Examples

```ts
overlay([
  { type: 'line', y: [1, 2] },
  { type: 'scatter', y: [2, 1] },
]).startsWith('<svg'); // => true
```

### Labels

```ts
overlay([{ type: 'line', y: [1, 2], label: 'a' }], { legend: true }).startsWith('<svg'); // => true
```

## See Also

[`plot`](plot.md) accepts the same layer array as its first argument and routes it here.
