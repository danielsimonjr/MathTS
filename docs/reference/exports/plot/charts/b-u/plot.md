# plot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-plot`](https://www.npmjs.com/package/@danielsimonjr/mathts-plot)

**Source:** [`plot/src/charts/plot.ts`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/charts/plot.ts)

**Surfaces:** package root

**Usage**

```ts
plot(a: unknown, b?: unknown, c?: PlotOptions): string
```

**See Also:** [`toTikZ`](toTikZ.md)
<!-- END GENERATED -->

Generic entry point of the 2-D and 3-D plots, with four data forms.

## Details

- `plot(y, opts?)` plots one series against the index axis, `plot(x, y, opts?)` plots a line, `plot(layers, opts?)` renders a layer array as an overlay, and `plot(source, opts?)` samples an expression string.
- The expression form parses `source` with the expression engine, collects its free variables, and auto-selects the mark: one variable samples a line over `[from, to]` (default `[-10, 10]`, 200 samples), and two variables draw a contour (default) or a surface with `kind: '3d'` or `kind: 'surface'`. Evaluations that fail become gaps, and the sampled call carries a `title` defaulting to the source text.
- The single-series and layer-array forms route to [`line`](line.md) and [`overlay`](overlay.md); the expression form routes to [`line`](line.md), [`contour`](contour.md) or [`surface`](../../three/c-s/surface.md).
- The `update` method of `plot` is the [`update`](update.md) function, so `plot.update(el, [1, 2])` mounts or patches a live chart.
- The output is SVG text (default) or TikZ (`format: 'tikz'`).

## Examples

### Basic Examples

```ts
plot([1, 2, 3]).startsWith('<svg'); // => true
```

### Expression Sampling

```ts
plot('x^2', { from: -2, to: 2, samples: 5 }).startsWith('<svg'); // => true
```

### Scope and Options

```ts
plot('a*x', { from: 0, to: 4, samples: 5, scope: { a: 3 }, xLabel: 'x' }).startsWith('<svg'); // => true
```

## See Also

[`toTikZ`](toTikZ.md) accepts the same input and emits TikZ, [`overlay`](overlay.md) takes the same layer array directly, and [`update`](update.md) patches a mounted chart in place.
