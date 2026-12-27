# knt2brk

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/knots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/knots.ts)

**Surfaces:** functions export

**Usage**

```ts
knt2brk(t: SplineVectorInput): Knt2BrkResult
```

**See Also:** [`aptknt`](../a/aptknt.md) · [`augknt`](../a/augknt.md) · [`aveknt`](../a/aveknt.md) · [`brk2knt`](../b-1/brk2knt.md) · [`chbpnt`](../c-1/chbpnt.md) · [`knt2mlt`](knt2mlt.md) · [`newknt`](../n/newknt.md) · [`optknt`](../o/optknt.md)
<!-- END GENERATED -->

Breakpoints and multiplicities of a knot sequence (MATLAB `knt2brk`).

## Details

- `knt2brk(t)` splits the knot sequence `t` into the strictly increasing breakpoints and the multiplicity of each — the inverse of `brk2knt`.

## Examples

### Basic Examples

```ts
knt2brk([0, 0, 0, 1, 2, 2, 2]); // => { breaks: [0, 1, 2], mults: [3, 1, 3] }
```

## See Also

[`brk2knt`](../b-1/brk2knt.md) re-expands what this reports, and [`knt2mlt`](knt2mlt.md) reads the multiplicities in place.
