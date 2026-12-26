# toTeX

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-workbook`](https://www.npmjs.com/package/@danielsimonjr/mathts-workbook)

**Source:** [`workbook/src/render/tex.ts`](https://github.com/danielsimonjr/MathTS/blob/main/workbook/src/render/tex.ts)

**Surfaces:** package root

**Usage**

```ts
toTeX(doc: RenderDoc, options?: ToTexOptions): string
```

<!-- END GENERATED -->

Render a render document to a self-contained LaTeX document.

## Details

- `toTeX(doc, options?)` joins the rendered cell bodies into a standalone document with a preamble (`article`, `amsmath`, `tikz`, `listings`, `xcolor`, `geometry`, `hyperref`). With `options.fragment`, the preamble, the title and the author are left out, so the result is a body for `\input`.
- `doc` carries `title`, `author` and `cells`; `options.parse` is a parser for equation cells, called with the content of each equation cell; its `toTex()` output is typeset as display math, and a parser that throws, or is absent, leaves the escaping source in `\texttt`.
- A markdown cell is rendered through `markdownToTex`; a code cell as a `lstlisting` with its id as a caption and its output or error as a `verbatim` block; a test cell as a colored `[PASS]`, `[FAIL]`, `[ERROR]` or `[NOT RUN]` status line; a data cell as a `verbatim` block; a chart cell as embedded TikZ. All plain text is LaTeX-escaped, and the function never throws.

## Examples

### Basic Examples

```ts
const doc = { cells: [{ type: 'markdown', content: 'hi' }] };
toTeX(doc, { fragment: true }); // => 'hi'
```

### Scope

An equation cell through a parser, with its `toTex` output as display math:

```ts
const doc = { cells: [{ type: 'equation', content: 'x^2' }] };
toTeX(doc, { fragment: true, parse: (expr) => ({ toTex: () => expr + '-tex' }) }); // => '\\[ x^2-tex \\]'
```

A title and an author land in the preamble:

```ts
const doc = { title: 'T', cells: [{ type: 'markdown', content: 'hi' }] };
toTeX(doc).split('\n')[7]; // => '\\title{T}'
```

## See Also

[`formatResult`](formatResult.md) renders one result as terminal text. [`mathMLToSVG`](mathMLToSVG.md) typesets a MathML fragment as SVG.
