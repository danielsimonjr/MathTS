# csape

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/cubic-splines.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/cubic-splines.ts)

**Surfaces:** functions export

**Usage**

```ts
csape(x: SplineVectorInput, y: SplineVectorInput, conds: CsapeCondition = 'complete', valconds?: readonly [number, number]): PPForm
```

**See Also:** [`csapi`](csapi.md) · [`lspline`](../l-1/lspline.md) · [`pspline`](../p/pspline.md) · [`spline`](../s-2/spline.md)
<!-- END GENERATED -->

Cubic spline interpolation with selectable end conditions (MATLAB `csape`).

## Details

- `csape(x, y, conds?, valconds?)` fits a cubic spline through `(x, y)` as a `PPForm` under one end condition: `'complete'`/`'clamped'` (default, first derivatives, default `[0, 0]` or from `valconds`), `'not-a-knot'`, `'periodic'`, `'second'` (second derivatives, default `[0, 0]`), `'variational'`/`'natural'` (zero second derivatives), `'parabolic'` (zero third derivative on the end pieces), or a pair `[leftOrder, rightOrder]` with `valconds`.
- A `y` of length `x.length + 2` encodes the two endpoint values MATLAB-style, consumed per the chosen condition.
- `x` must be strictly increasing; evaluate the result with [`ppval`](../p/ppval.md) or `fnval`.

## Examples

### Basic Examples

A natural spline through `y = x^2` points:

```ts
const pp = csape([0, 1, 2, 3], [0, 1, 4, 9], 'natural');
pp.breaks; // => [0, 1, 2, 3]
```

Evaluate the natural spline at the midpoint `0.5`; the not-a-knot interpolant stays closer to the parabola:

```ts
ppval(csape([0, 1, 2, 3], [0, 1, 4, 9], 'natural'), 0.5); // => 0.35
ppval(csapi([0, 1, 2, 3], [0, 1, 4, 9]), 0.5); // => 0.25
```

## See Also

[`csapi`](csapi.md) fixes the end conditions to not-a-knot, [`ppval`](../p/ppval.md) evaluates the returned form, and [`csaps`](csaps.md) trades data fidelity for smoothness.
