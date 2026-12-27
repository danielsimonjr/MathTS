# tpaps

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/tpaps-rbf.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/tpaps-rbf.ts)

**Surfaces:** functions export

**Usage**

```ts
tpaps(points: readonly (readonly number[])[], values: SplineVectorInput | readonly (readonly number[])[], p?: number): STForm
```

**See Also:** [`stmak`](../s-3/stmak.md)
<!-- END GENERATED -->

Thin-plate spline smoothing of scattered data (MATLAB `tpaps`).

## Details

- `tpaps(x, y, s?)` fits the thin-plate spline to the scattered points `(x[i], y[i], y[i])` — the values with the smoothing parameter `s` — returning the `st` structure of the translate expansion; larger `s` smooths more.
- The smoothing records on `.smoothing`, and `stmak` builds the same form by hand.

## Examples

### Basic Examples

The plane data interpolates at `s = 1`'s near-zero residual:

```ts
tpaps(
  [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ],
  [1, 3, 4, 6],
  1
).type; // => 'tp00'
```

## See Also

[`stmak`](../s-3/stmak.md) constructs the form, and [`griddatan`](../g-h/griddatan.md) interpolates without smoothing.
