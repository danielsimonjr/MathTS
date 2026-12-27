# integral3

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/rules-and-multiple-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/rules-and-multiple-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
integral3(f: (x: number, y: number, z: number) => number, xmin: number, xmax: number, ymin: Limit1, ymax: Limit1, zmin: Limit2, zmax: Limit2, opts?: MultiIntegralOptions): QuadResult
```

**See Also:** [`clenshawCurtis`](../c-1/clenshawCurtis.md) · [`dblquad`](../d/dblquad.md) · [`integral2`](integral2.md) · [`nquad`](../n/nquad.md) · [`quad2d`](../q/quad2d.md) · [`tanhSinh`](../t-w/tanhSinh.md) · [`tplquad`](../t-w/tplquad.md)
<!-- END GENERATED -->

Iterated triple integral (MATLAB `integral3`).

## Details

- `integral3(f, ax, bx, gy, hy, gz, hz)` integrates `f(x, y, z)` over the variable-limit box `[ax, bx] x [gy(x), hy(x)] x [gz(x, y), hz(x, y)]`; the inner limits are constants or functions of the outer variables.
- The result `{ value, error, converged }` carries estimate, error and convergence, and `opts` tunes each nesting level.

## Examples

### Basic Examples

The volume of the unit cube:

```ts
integral3((x, y, z) => 1, 0, 1, 0, 1, 0, 1).value; // => 0.9999999999999909
```

## See Also

[`integral2`](integral2.md) is the 2-D form, and [`cubature`](../c-2/cubature.md) splits the box directly for higher dimensions.
