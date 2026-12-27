# BernsteinBasis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/bpoly.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/bpoly.ts)

**Surfaces:** functions export

**Usage**

```ts
BernsteinBasis(d: number, n: number, x: number): number
BernsteinBasis(d: number, n: number, x: SplineVectorInput): number[]
BernsteinBasis(d: number, n: number, x: number | SplineVectorInput): number | number[]
```

<!-- END GENERATED -->

Bernstein basis polynomial `B_{n, d}(x)` on `[0, 1]`.

## Details

- `BernsteinBasis(d, n, x)` returns `C(d, n) * x^n * (1 - x)^(d - n)`, the `n`-th Bernstein basis of degree `d`.
- The value is `0` outside `[0, 1]`, outside `0 <= n <= d`, and for a non-integer or negative degree.
- `x` may be one number or an array of numbers; an array input returns an array.

## Examples

### Basic Examples

```ts
BernsteinBasis(3, 1, 0.5); // => 0.375
BernsteinBasis(3, 0, 0.25); // => 0.421875
```

An array `x` evaluates elementwise:

```ts
BernsteinBasis(3, 1, [0, 0.5]); // => [0, 0.375]
```

### Properties and Relations

The bases of one degree sum to `1` on `[0, 1]`:

```ts
const parts = [0, 1, 2, 3].map((n) => BernsteinBasis(3, n, 0.5));
parts.reduce((a, b) => a + b, 0); // => 1
```

## See Also

`BPoly` holds piecewise Bernstein polynomials, and the spline suite starts at [`bsplineEval`](bsplineEval.md).
