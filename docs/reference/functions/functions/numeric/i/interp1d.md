# interp1d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/interp1d.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/interp1d.ts)

**Surfaces:** functions export

**Usage**

```ts
interp1d(x: SplineVectorInput, y: SplineVectorInput, options?: Interp1dOptions | Interp1dKind): Interp1dCallable
interp1d(x: SplineVectorInput, y: readonly (readonly number[])[], options?: Interp1dOptions | Interp1dKind): Interp1dMatrixCallable
interp1d(x: NumericOrUnitVector, y: NumericOrUnitVector, options?: UnitInterp1dOptions | Interp1dKind): UnitInterp1dCallable
interp1d(x: SplineVectorInput | NumericOrUnitVector, y: SplineVectorInput | readonly (readonly number[])[] | NumericOrUnitVector, options: Interp1dOptions | UnitInterp1dOptions | Interp1dKind = {}): Interp1dCallable | Interp1dMatrixCallable | Un...
```

**See Also:** [`interp`](interp.md) · [`interp1`](interp1.md) · [`interpft`](interpft.md) · [`linterp`](../l-1/linterp.md)
<!-- END GENERATED -->

1-D interpolation object with method selection (SciPy `interp1d`).

## Details

- `interp1d(x, v, ...)` builds a SciPy-style interpolator object over equidistant or arbitrary samples; calling it with queries evaluates under the chosen method, and the object keeps the method, fill and bounds settings from construction.
- MATLAB's method names map through `interp1`; the construction validates monotone nodes and accepts unit samples end to end.

## Examples

### Basic Examples

An interpolator object evaluates repeatedly:

```ts
const f = interp1d([0, 1, 2], [0, 1, 4]);
f(0.5); // => 0.5
f([1.5]); // => [2.5]
```

## See Also

[`interp1`](interp1.md) is the stateless MATLAB-style call, and `csapi` builds splines in object form.
