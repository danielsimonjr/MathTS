# quadVec

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/quadrature/quad-vec.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/quadrature/quad-vec.ts)

**Surfaces:** functions export

**Usage**

```ts
quadVec(f: (x: number) => number, a: number, b: number, opts?: QuadVecOptions): QuadVecResult<number>
quadVec(f: (x: number) => readonly number[] | Float64Array, a: number, b: number, opts?: QuadVecOptions): QuadVecResult<number[]>
quadVec(f: (x: number) => QuadVecOutput, a: number, b: number, opts?: QuadVecOptions): QuadVecResult<NDNumericArray>
quadVec(f: (x: number) => QuadVecOutput, a: number, b: number, opts: QuadVecOptions = {}): QuadVecResult<NDNumericArray>
```

**See Also:** [`integral`](../i/integral.md) · [`quadgk`](quadgk.md)
<!-- END GENERATED -->

Array-valued adaptive quadrature (SciPy `quad_vec`).

## Details

- `quadVec(f, a, b, opts?)` integrates an integrand that returns a scalar or a rectangular array, subdividing adaptively with the max-heap panel error norm; the 21-point Gauss-Kronrod rule runs on finite intervals and the 15-point on infinite ones, with `'trapezoid'` selectable.
- The result `{ value, error, converged }` matches the array shape; `opts.rule`, tolerances, breakpoints and `fullOutput` complete the SciPy surface.

## Examples

### Basic Examples

Integrate `[x, x^2]` over `[0, 1]`, whose value is `[0.5, 1/3]`:

```ts
quadVec((x) => [x, x * x], 0, 1).value; // => [0.5, 0.3333333333333333]
```

## See Also

[`quad`](quad.md) carries the scalar form, and [`integral`](../i/integral.md) auto-detects the array-valued case.
