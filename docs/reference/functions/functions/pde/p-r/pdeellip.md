# pdeellip

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/pde/pde-geometry/csg-shapes.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/pde/pde-geometry/csg-shapes.ts)

**Surfaces:** functions export

**Usage**

```ts
pdeellip(xc: number, yc: number, a: number, b: number, phi = 0, label = 'E1'): PDEShape
```

**See Also:** [`pdearcl`](pdearcl.md) · [`pdecirc`](pdecirc.md) · [`pdepoly`](pdepoly.md) · [`pderect`](pderect.md)
<!-- END GENERATED -->

Wolfram-style ellipse shape for `decsg` (MATLAB `pdeellip(xc, yc, a, b, phi, label)`).

## Details

- Returns a `PDEShape` record `{ gd: [4, xc, yc, a, b, phi], label }` (type code `4`); `a` and `b` are the semi-axes, `phi` the rotation in radians (default `0`).
- `label` defaults to `'E1'`.

## Examples

### Basic Examples

```ts
const s = pdeellip(0, 0, 2, 1);
s.label; // => 'E1'
s.gd[0]; // => 4
```

## See Also

[`pdecirc`](pdecirc.md), [`pderect`](pderect.md), [`pdepoly`](pdepoly.md), and [`decsg`](../a-d/decsg.md).
