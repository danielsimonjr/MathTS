# splinsert

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/dierckx-splines/spline-calculus.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/dierckx-splines/spline-calculus.ts)

**Surfaces:** functions export

**Usage**

```ts
splinsert(x: number, tck: TckInput, m?: number, options?: SplinsertOptions): ScalarTck
splinsert(x: number, tck: CurveTckInput, m?: number, options?: SplinsertOptions): ScalarTck | CurveTck
splinsert(x: number, tck: CurveTckInput, m = 1, options: SplinsertOptions = {}): ScalarTck | CurveTck
```

**See Also:** [`spalde`](spalde.md) · [`splantider`](splantider.md) · [`splder`](splder.md) · [`splint`](splint.md) · [`sproot`](../s-3/sproot.md)
<!-- END GENERATED -->

Knot insertion without changing the spline (SciPy `insert`).

## Details

- `splinsert(x, tck, m?, options?)` splits at the site `x` inside the base interval, inserting the knot `m` times (default `1`) with no change of value; `options.per` keeps the periodic structure of the outer knots and coefficients.

## Examples

### Basic Examples

Split the linear step spline at the midpoint:

```ts
splinsert(0.5, { t: [0, 0, 1, 1], c: [0, 1], k: 1 }); // => { t: [0, 0, 0.5, 1, 1], c: [0, 0.5, 1], k: 1 }
```

## See Also

[`fnrfn`](../f-2/fnrfn.md) merges added breaks in bulk, and [`fnbrk`](../f-2/fnbrk.md) reads the refined knots.
