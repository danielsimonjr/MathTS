# quad2d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/rules-and-multiple-integrals.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/rules-and-multiple-integrals.ts)

**Surfaces:** functions export

**Usage**

```ts
quad2d(f: (x: number, y: number) => number, a: number, b: number, c: Limit1, d: Limit1, opts?: MultiIntegralOptions): QuadResult
```

**See Also:** [`clenshawCurtis`](../c-1/clenshawCurtis.md) · [`dblquad`](../d/dblquad.md) · [`integral2`](../i/integral2.md) · [`integral3`](../i/integral3.md) · [`nquad`](../n/nquad.md) · [`tanhSinh`](../t-w/tanhSinh.md) · [`tplquad`](../t-w/tplquad.md)
<!-- END GENERATED -->

Adaptive 2-D quadrature over a box (MATLAB `integral2` engine).

## Details

- `quad2d(f, xa, xb, ya, yb)` integrates the point-valued integrand over the box with the iterated adaptive rule of the module; constant inner limits only.
- The result `{ value, error, converged }` reports the estimate; tolerances and panel limits ride on `opts`.

## Examples

### Basic Examples

Integrate `x + y` over the unit square, exactly `1`:

```ts
quad2d((x, y) => x + y, 0, 1, 0, 1).value; // => 0.999999999999994
```

## See Also

[`integral2`](../i/integral2.md) adds variable inner limits, [`dblquad`](../d/dblquad.md) is the SciPy-ordered form, and [`cubature`](../c-2/cubature.md) subdivides N-D boxes directly.
