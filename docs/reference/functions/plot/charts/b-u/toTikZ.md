# toTikZ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-plot`](https://www.npmjs.com/package/@danielsimonjr/mathts-plot)

**Source:** [`plot/src/charts/plot.ts`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/charts/plot.ts)

**Surfaces:** package root

**Usage**

```ts
toTikZ(a: unknown, b?: unknown, c?: PlotOptions): string
```

**See Also:** [`plot`](plot.md)
<!-- END GENERATED -->

Generic TikZ entry point with the same polymorphism as `plot`.

## Details

- `toTikZ(a, b?, c?)` accepts everything [`plot`](plot.md) accepts — expression strings, layer arrays and `(x, y)` series — and forces the TikZ output format. The usage lines and options carry over from [`plot`](plot.md).
- The output is a standalone LaTeX document: a `documentclass` with the `standalone` class and one `tikzpicture` (or one per panel of a multi-panel chart).
- The option `tikz: { standalone: false }` drops the document wrapper and `tikz: { scale: n }` scales the picture; both belong to [`PlotOptions`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/render/types.ts).

## Examples

### Basic Examples

```ts
toTikZ([0, 1], [0, 2]).startsWith('\\documentclass'); // => true
```

```ts
toTikZ([0, 1], [0, 2]).includes('tikzpicture'); // => true
```

## See Also

[`plot`](plot.md) accepts identical input and emits SVG by default, `format: 'tikz'` selects the same TikZ backend on any plot function, and [`PlotOptions`](https://github.com/danielsimonjr/MathTS/blob/main/plot/src/render/types.ts) lists the output options.
