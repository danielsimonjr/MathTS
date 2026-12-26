# csaps

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/matlab-forms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/matlab-forms.ts)

**Surfaces:** functions export

**Usage**

```ts
csaps(x: SplineVectorInput, y: SplineVectorInput, p?: number): CsapsPPForm
csaps(x: SplineVectorInput, y: SplineVectorInput, p: number | undefined, xx: number, w?: SplineVectorInput): number
csaps(x: SplineVectorInput, y: SplineVectorInput, p: number | undefined, xx: SplineVectorInput, w?: SplineVectorInput): number[]
csaps(x: SplineVectorInput, y: SplineVectorInput, p?: number, xx?: number | SplineVectorInput, w?: SplineVectorInput): CsapsPPForm | number | number[]
```

**See Also:** [`cscvn`](cscvn.md) · [`rpmak`](../r-2/rpmak.md) · [`rscvn`](../r-2/rscvn.md) · [`rsmak`](../r-2/rsmak.md)
<!-- END GENERATED -->

Cubic smoothing spline with a smoothing parameter (MATLAB `csaps`).

## Details

- `csaps(x, y, p?)` minimizes `p * sum w_i (y_i - f(x_i))^2 + (1 - p) * integral (f'')^2` with the Reinsch/de Boor pentadiagonal solve, returning a `CsapsPPForm` that records the chosen `p` in `.smoothing`.
- `p = 1` is the exact natural spline interpolant, `p = 0` the weighted least-squares line, and an omitted or negative `p` picks the automatic parameter — `p = 1 / (1 + h^3 / 6)` scaled by the average spacing.
- `csaps(x, y, p, xx, w?)` evaluates at one point or a vector; `w` holds strictly positive weights.
- `x` needs at least 2 strictly increasing values.

## Examples

### Basic Examples

Fit and evaluate with the returned piecewise form:

```ts
ppval(csaps([0, 1, 2, 3, 4], [0, 1, 4, 9, 16], 1), 2.5); // => 6.232142857142858
```

The smoothing parameter sweeps between interpolant and line:

```ts
csaps([0, 1, 2, 3], [0, 1, 4, 9], 1, 2.5); // => 6.35
csaps([0, 1, 2, 3], [0, 1, 4, 9], 0.5, 2.5); // => 6.455882352941177
```

## See Also

[`spaps`](../s-2/spaps.md) smooths to a residual tolerance instead, [`csape`](csape.md) interpolates with end conditions, and [`EstimatedBackground`](../e/EstimatedBackground.md) is an application of the same idea.
