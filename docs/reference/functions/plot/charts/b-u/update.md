# update

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-plot`](https://www.npmjs.com/package/@danielsimonjr/mathts-plot)

**Source:** [`plot/src/charts/update.ts`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/charts/update.ts)

**Surfaces:** package root

**Usage**

```ts
update(el: PlotHostElement, y: Layer2D['y'], opts?: PlotOptions): void
update(el: PlotHostElement, x: Layer2D['x'], y: Layer2D['y'], opts?: PlotOptions): void
update(el: PlotHostElement, layers: Layer2D[], opts?: PlotOptions): void
```

<!-- END GENERATED -->

Mount a plot in a DOM element and patch a live line chart in place.

## Details

- `update(el, data, opts?)` mounts the SVG of one line chart under `el` on the first call. A later call with a single line layer patches the polyline and the point nodes in place when the axes, size, title and point count are unchanged, so live dashboards keep the same nodes between frames.
- A different mark type, a changed point count or a changed data range replaces the mounted SVG in the container instead of patching, so stale nodes are not left behind and points stay on the axes.
- The three call forms match [`plot`](plot.md): `(el, y, opts?)` uses the index axis, `(el, x, y, opts?)` sets x-coordinates, and `(el, layers, opts?)` accepts layer objects.
- `el` is a DOM `Element` in a project with the DOM lib. A `DOMParser` is required to mount new SVG: in a runtime without one the call throws a `TypeError`. Patching runs without a `DOMParser` once the SVG is mounted.
- The function returns nothing: keep the same `el` between frames.

## Examples

### Basic Examples

Here a detached document stands in for the dashboard. In a browser you can use an existing chart container instead.

```ts
const doc = new DOMParser().parseFromString('<div id="chart"></div>', 'text/html');
const el = doc.getElementById('chart');
if (!el) throw new Error('Missing chart container');
update(el, [1, 2, 3]);
const first = el.firstChild;
first?.nodeName; // => 'svg'
update(el, [1, 2.5, 3]);
el.firstChild === first; // => true
update(el, [1, 2, 3, 4]);
el.firstChild === first; // => false
```

## See Also

[`plot`](plot.md) returns fresh SVG text on every call instead of patching a mounted chart.
