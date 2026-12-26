# tplquad

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/rules-and-multiple-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/rules-and-multiple-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
tplquad(f: (z: number, y: number, x: number) => number, ax: number, bx: number, gy: Limit1, hy: Limit1, qz: Limit2, rz: Limit2, opts?: QuadOptions): QuadResult
```

**See Also:** [`clenshawCurtis`](../c-1/clenshawCurtis.md) · [`dblquad`](../d/dblquad.md) · [`integral2`](../i/integral2.md) · [`integral3`](../i/integral3.md) · [`nquad`](../n/nquad.md) · [`quad2d`](../q/quad2d.md) · [`tanhSinh`](tanhSinh.md)
<!-- END GENERATED -->

Iterated triple integral (SciPy `tplquad`).

## Details

- `tplquad(f, ax, bx, gy, hy, gz, hz)` integrates `f(z, y, x)` in the SciPy order over the variable-limit box; each level runs the adaptive rule with the shared options.
- The result `{ value, error, converged }` carries the estimate.

## Examples

### Basic Examples

The unit cube's volume:

```ts
tplquad((x, y, z) => 1, 0, 1, 0, 1, 0, 1).value; // => 0.9999999999999909
```

## See Also

[`dblquad`](../d/dblquad.md) and [`integral3`](../i/integral3.md) are the 2-level and MATLAB-named forms, and [`cubature`](../c-2/cubature.md) handles the N-D box.
