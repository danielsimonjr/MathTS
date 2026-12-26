# splint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/dierckx-splines/spline-calculus.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/dierckx-splines/spline-calculus.ts)

**Surfaces:** functions export

**Usage**

```ts
splint(a: number, b: number, tck: TckInput): number
splint(a: number, b: number, tck: CurveTckInput): number | number[]
splint(a: number, b: number, tck: CurveTckInput): number | number[]
```

**See Also:** [`spalde`](spalde.md) · [`splantider`](splantider.md) · [`splder`](splder.md) · [`splinsert`](splinsert.md) · [`sproot`](../s-3/sproot.md)
<!-- END GENERATED -->

Definite integral of a spline between two points (SciPy `splint`).

## Details

- `splint(a, b, tck)` integrates the B-spline tuple from `a` to `b` in closed form; the spline counts as zero outside its base interval `[t[k], t[n]]`, and a curve answers one integral per coordinate.

## Examples

### Basic Examples

The quadratic step spline integrates a third over its base interval:

```ts
splint(0, 1, { t: [0, 0, 0, 1, 1, 1], c: [0, 0, 1], k: 2 }); // => 0.3333333333333333
```

## See Also

[`splantider`](splantider.md) builds the antiderivative spline, and [`fnint`](../f-2/fnint.md) is the MATLAB-named variant.
