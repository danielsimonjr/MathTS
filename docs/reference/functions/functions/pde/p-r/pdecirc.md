# pdecirc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/csg-shapes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/csg-shapes.ts)

**Surfaces:** functions export

**Usage**

```ts
pdecirc(xc: number, yc: number, radius: number, label = 'C1'): PDEShape
```

**See Also:** [`pdearcl`](pdearcl.md) · [`pdeellip`](pdeellip.md) · [`pdepoly`](pdepoly.md) · [`pderect`](pderect.md)
<!-- END GENERATED -->

Wolfram-style circle shape for `decsg` (MATLAB `pdecirc(xc, yc, radius, label)`).

## Details

- Returns a `PDEShape` record `{ gd: [1, xc, yc, R], label }`; `gd` is one column of the geometry description matrix of [`decsg`](../a-d/decsg.md).
- `label` defaults to `'C1'`; every shape in one `decsg` call needs a distinct name.

## Examples

### Basic Examples

```ts
const s = pdecirc(0, 0, 1);
s.label; // => 'C1'
s.gd[0]; // => 1
```

## See Also

[`pdeellip`](pdeellip.md), [`pdepoly`](pdepoly.md), [`pderect`](pderect.md), and [`decsg`](../a-d/decsg.md).
