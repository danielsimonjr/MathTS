# integral2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/rules-and-multiple-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/rules-and-multiple-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
integral2(f: (x: number, y: number) => number, xmin: number, xmax: number, ymin: Limit1, ymax: Limit1, opts?: MultiIntegralOptions): QuadResult
```

**See Also:** [`clenshawCurtis`](../c-1/clenshawCurtis.md) · [`dblquad`](../d/dblquad.md) · [`integral3`](integral3.md) · [`nquad`](../n/nquad.md) · [`quad2d`](../q/quad2d.md) · [`tanhSinh`](../t-w/tanhSinh.md) · [`tplquad`](../t-w/tplquad.md)
<!-- END GENERATED -->

Iterated double integral over a rectangular box (MATLAB `integral2`).

## Details

- `integral2(f, ax, bx, gy, hy)` integrates `f(x, y)` over `[ax, bx] x [gy(x), hy(x)]`; the inner limits are constants or functions of the outer variable.
- The result `{ value, error, converged }` carries the estimate, its error estimate and convergence, with tolerances and subdivision caps on `opts`.

## Examples

### Basic Examples

Integrate `x + y` over the unit square, whose value is exactly `1`:

```ts
integral2((x, y) => x + y, 0, 1, 0, 1).value; // => 0.999999999999994
```

## See Also

[`integral3`](integral3.md) adds a third level, [`dblquad`](../d/dblquad.md) is the SciPy-ordered form, and [`cubature`](../c-2/cubature.md) handles N-D boxes directly.
