# MathTS Scientific Workbook Format Specification

> **Status:** Design draft (December 2025, revised December 28, 2026). The
> [Workbook library and `mtsw` CLI](../../../workbook/README.md) support v1.0 and
> v2.0 YAML, MathTS expression cells and headless SVG/TikZ charts. The
> [Workbench desktop app and Node API](../../../workbench/README.md) provide
> FourJS scenes and SciEngJS rendering. Section 5 below distinguishes workbook
> validation from rendering. Other portions of this draft describe design goals.

## `.mtsw` — MathTS Scientific Workbook

**Version**: 1.1.0-draft  
**Author**: Daniel Simon Jr. (@danielsimonjr)  
**Date**: December 2025 (revised December 28, 2026)  
**Inspired by**: ipyaml, Maple, Mathematica, Observable, marimo

---

## Executive Summary

The MathTS Scientific Workbook (`.mtsw`) is a YAML-based, human-readable, Git-friendly document format designed for scientific computing. It combines:

- **Maple/Mathematica-style** symbolic and numeric computation
- **Scientific visualization** with headless SVG/TikZ charts via `@danielsimonjr/mathts-plot` and separate FourJS and SciEngJS rendering APIs in Workbench
- **Reactive execution** (à la Observable/marimo)
- **Publication-ready output** (LaTeX, PDF, HTML)
- **TypeScript-native** runtime (no Python dependency)

The format is designed for theoretical physics research, tensor mathematics, and other scientific computing workflows that benefit from reactive YAML notebooks.

---

## Design Principles

1. **Human-First**: Readable and editable in any text editor
2. **Git-Friendly**: Clean diffs, mergeable, no binary blobs
3. **Web-Native**: Runs in browser via MathTS + WebGPU/WASM
4. **Reactive**: Cell dependency graph with automatic re-execution
5. **Beautiful**: LaTeX math, FourJS 3D visuals and SciEngJS 2D scientific graphics, publication quality
6. **Extensible**: Plugin system for custom cell types and renderers

---

## File Format

### Extension & MIME Type

- **Extension**: `.mtsw` or `.mtsw.yaml`
- **MIME Type**: `application/vnd.mathts.workbook+yaml`
- **Encoding**: UTF-8 (required for mathematical symbols)

---

## Document Structure

```yaml
version: '1.0'

metadata:
  title: 'Workbook Title'
  author: 'Author Name'
  created: 2025-12-05T20:00:00Z
  modified: 2025-12-05T21:30:00Z
  description: 'Description of the workbook'
  tags: [tag1, tag2, tag3]
  license: MIT

runtime:
  engine: mathts # mathts | python | julia
  version: '>=1.0.0'
  packages:
    - '@danielsimonjr/mathts-core'
    - '@danielsimonjr/mathts-tensor'
  execution: reactive # reactive | sequential | manual

cells:
  # Cell definitions...

outputs:
  # Cached execution results (optional, can be gitignored)
```

---

## Cell Types

### 1. Markdown Cell

```yaml
- markdown: |
    # Heading

    This is **bold** and $x^2$ is inline math.

    $$\int_0^\infty e^{-x^2} dx = \frac{\sqrt{\pi}}{2}$$
  id: intro
```

### 2. Code Cell (TypeScript)

```yaml
- code: |
    import { Matrix } from '@danielsimonjr/mathts-core';

    const A = Matrix.random(3, 3);
    const det = A.determinant();

    console.log('det(A) =', det);
    export { A, det };
  id: matrix-calc
  language: typescript
  depends_on: [some-other-cell]
```

### 3. Tensor Cell (Einstein Notation)

```yaml
- tensor: |
    # Metric tensor
    g_{μν} = diag(-1, 1, 1, 1)

    # Christoffel symbols
    Γ^α_{βγ} = (1/2) g^{αδ} (∂_β g_{δγ} + ∂_γ g_{βδ} - ∂_δ g_{βγ})
  id: metric-def
  notation: einstein
```

### 4. Equation Cell (LaTeX)

```yaml
- equation: |
    \frac{d^2 x^\mu}{d\tau^2} + \Gamma^\mu_{\alpha\beta} 
    \frac{dx^\alpha}{d\tau} \frac{dx^\beta}{d\tau} = 0
  id: geodesic-eq
  label: eq:geodesic
  numbered: true
```

### 5. Visualization Cell (FourJS / SciEngJS / `@danielsimonjr/mathts-plot`)

**2D charts in v1.0 and v2.0.** A `visualization` cell contains a YAML mapping inside its text block. With `renderer: plot` or no renderer, choose `line`, `scatter` or `bar`. Set `x.data` and `y.data` to arrays or cell IDs. Headless exports use `@danielsimonjr/mathts-plot` for inline SVG in HTML and Jupyter, and TikZ in LaTeX and PDF. This excerpt uses the `lambdas` and `nus` cells from [the speed of light example](../../../examples/lightspeed.mtsw).

```yaml
- visualization: |
    type: line
    title: "Vacuum: frequency vs wavelength"
    x: { label: "wavelength λ (m)", data: lambdas }
    y: { label: "frequency ν (Hz)", data: nus }
  id: dispersionChart
  depends_on: [lambdas, nus]
```

**FourJS and SciEngJS specifications.** The following v2.0 workbook uses two forms accepted by `validateChartSpecs()`. Place `renderer` inside the `visualization` block. The outer `id` and `depends_on` fields belong to the workbook cell.

```yaml
version: '2.0'
cells:
  - data: '[[0, 1], [1, 2]]'
    id: grid
  - visualization: |
      renderer: fourjs
      sceneType: surface
      data: { values: grid }
      camera: { position: [3, 3, 3], target: [0, 0, 0] }
      bounds: { x: [-1, 1], y: [-1, 1] }
    id: surf
    depends_on: [grid]
  - visualization: |
      renderer: sciengjs
      engine: dot
      source: 'digraph { a -> b }'
    id: graph
```

- **FourJS** requires `sceneType`. The validator accepts `surface`, `parametric`, `curve3d`, `vectorField`, `tensorGlyph`, `spacetime` and `custom`. It checks cell references and requires mappings for `camera` and `bounds` when supplied. Workbench’s `buildScientificScene()` implements the six named scene types. For the surface above, resolve the grid values and pass `kind: 'surface'`, coordinate arrays `x` and `y`, and the grid as `z`. There is no built-in `custom` builder.
- **SciEngJS** accepts `engine` or `format` with `dot`, `smiles`, `mol`, `mathml` or `cad`. Supply nonempty `source` text or reference an existing cell with `data`. The Workbench API uses `type` for the input and `format` for the output, as in `renderSciEngDiagram({ type: 'dot', source: 'digraph { a -> b }', format: 'svg' })`.

**What appears on screen.** Workbench renders equation previews and the workbook dependency graph offline with SciEngJS. **3D View** displays a FourJS sample surface. The desktop SVG, glTF, GLB and USDA scene exports use that sample, even when SVG is selected from **Graph**. Choose DOT to export the dependency graph. Connecting these views to an arbitrary `visualization` cell remains planned. Headless workbook exports render the classic charts described above. See the [Workbench rendering and export specification](./MATHTS_WORKBENCH_SPECIFICATION.md) for the available APIs.

### 6. Data Cell

```yaml
- data: |
    initial_conditions:
      x0: 10.0
      v0: 0.1
    constants:
      G: 6.674e-11
      c: 2.998e8
  id: params
  format: yaml
```

### 7. Test Cell

```yaml
- test: |
    import { assert, almostEqual } from '@danielsimonjr/mathts-test';
    import { det } from '#matrix-calc';

    assert(det !== 0, 'Matrix should be invertible');
    almostEqual(det, expected, 1e-10);
  id: verify-calc
  timeout: 5000
  critical: true
```

### 8. Export Cell

```yaml
- export: |
    exportFigure('#viz-3d', { format: 'pdf', dpi: 300 });
    exportEquations(['#geodesic-eq'], { format: 'latex' });
  id: pub-export
  on_save: true
```

---

## Dependency & Reactivity

### Explicit Dependencies

```yaml
- code: |
    import { result } from '#previous-cell';
  id: next-cell
  depends_on: [previous-cell]
```

### Auto-Detection

The runtime analyzes `import ... from '#cell-id'` patterns to build the dependency graph automatically.

### Execution Modes

- **reactive**: Cells re-run when dependencies change
- **sequential**: Cells run top-to-bottom
- **manual**: Cells only run when explicitly triggered

---

## CLI Commands

```bash
# Create a v1 archive and review its source before granting consent
mtsw new study
mtsw describe study.mdz --preview
mtsw run study.mdz --trust

# Choose YAML explicitly for a text-based workflow
mtsw new workbook.mtsw
mtsw run workbook.mtsw
mtsw run workbook.mtsw --cell example

# Validate
mtsw validate workbook.mtsw

# Show dependency graph
mtsw graph workbook.mtsw --format mermaid

# Strip outputs for Git
mtsw strip workbook.mtsw > workbook-clean.mtsw

# Export
mtsw export workbook.mtsw --format html
mtsw export workbook.mtsw --format pdf
mtsw export workbook.mtsw --format ipynb

# Interactive server
mtsw serve workbook.mtsw --port 3000
```

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    Scientific Workbook UI                        │
│         (Monaco editor + reactive cells + LaTeX render)          │
└─────────────────────────────────────────────────────────────────┘
                              │
        ┌─────────────────────┼─────────────────────┐
        ▼                     ▼                     ▼
┌───────────────┐    ┌─────────────────┐    ┌───────────────────┐
│   Expression  │    │  Visualization  │    │  Document Export  │
│    Engine     │    │     Engine      │    │  (PDF, LaTeX)     │
└───────┬───────┘    └────────┬────────┘    └───────────────────┘
        │                     │
        └──────────┬──────────┘
                   ▼
┌─────────────────────────────────────────────────────────────────┐
│                         MathTS Core                              │
│    Tensors · Matrices · Symbolic · Numeric · WASM · WebGPU      │
└─────────────────────────────────────────────────────────────────┘
```

---

## Comparison with Existing Formats

| Feature           | `.mtsw`              | ipyaml  | Jupyter  | Maple     | Observable |
| ----------------- | -------------------- | ------- | -------- | --------- | ---------- |
| Human-readable    | ✅ YAML              | ✅ YAML | ❌ JSON  | ❌ Binary | ✅ JS      |
| Git-friendly      | ✅                   | ✅      | ❌       | ❌        | ✅         |
| Reactive          | ✅                   | ❌      | ❌       | Partial   | ✅         |
| Tensor notation   | ✅ Native            | ❌      | ❌       | ✅        | ❌         |
| 3D Visualization  | FourJS via Workbench | ❌      | Via libs | ✅        | Via libs   |
| WASM/GPU accel    | ✅                   | ❌      | ❌       | ❌        | ❌         |
| TypeScript native | ✅                   | ❌      | ❌       | ❌        | ✅         |

---

## Implementation Status

The scaffolding includes:

- [x] **Type definitions** (`src/types.ts`)
- [x] **YAML parser/serializer** (`src/parser/index.ts`)
- [x] **Dependency graph builder** (`src/runtime/graph.ts`)
- [x] **Cell executor** (`src/runtime/executor.ts`)
- [x] **CLI tool** (`src/cli.ts`)
- [x] **Example workbook** (`examples/schwarzschild-geodesics.mtsw`)
- [ ] MathTS integration
- [x] Headless SVG/TikZ charts and validation of FourJS scene and SciEngJS diagram specifications in `@danielsimonjr/mathts-workbook`
- [x] FourJS scene builders, interactive sample viewport and scene exports, plus SciEngJS equation previews and dependency graphs in `@danielsimonjr/mathts-workbench`
- [ ] Display a selected workbook cell’s scene or diagram in the desktop visualization pane
- [ ] Web UI (Monaco + reactive rendering)
- [ ] LaTeX/PDF export

---

## Next Steps

1. **Review this spec** — Does it capture the vision?
2. **Create the MathTS repo** — Integrate workbook package
3. **Build tensor engine** — WASM-accelerated computation
4. **Connect visualization cells** — Resolve workbook data references, pass the resulting scene or diagram to the [Workbench rendering APIs](./MATHTS_WORKBENCH_SPECIFICATION.md) and export the selected result.
5. **Build web UI** — Monaco editor + reactive cells

---

## Revision History

- **1.1.0-draft (December 28, 2026)**: Replaced third-party Three.js and D3 references with **FourJS** (`github.com/danielsimonjr/fourJS`, npm scope `@danielsimonjr`) for 3D visualization and **SciEngJS** (`github.com/danielsimonjr/SciengJS`, `@danielsimonjr/sciengjs`) for 2D scientific graphics and rendering, aligned with [MATHTS_WORKBENCH_SPECIFICATION.md](./MATHTS_WORKBENCH_SPECIFICATION.md) (v3.0.0) and the shipped `@danielsimonjr/mathts-workbook` / `@danielsimonjr/mathts-workbench` packages.
- **1.0.0-draft (December 2025)**: Initial `.mtsw` format design draft.
