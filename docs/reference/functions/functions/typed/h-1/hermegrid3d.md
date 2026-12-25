# hermegrid3d

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/orthogonal-series/hermite-e-series.ts)

**Surfaces:** functions export

**Usage**

```ts
hermegrid3d(x: number, y: number, z: number, c: readonly (readonly (readonly number[])[])[]): number
hermegrid3d(x: SeriesOperand, y: SeriesOperand, z: SeriesOperand, c: SeriesOperand): SeriesValue | import("@danie...
```

**See Also:** [`herme2poly`](herme2poly.md) · [`hermeadd`](hermeadd.md) · [`hermecompanion`](hermecompanion.md) · [`hermeder`](hermeder.md) · [`hermediv`](hermediv.md) · [`hermefit`](hermefit.md) · [`hermefromroots`](hermefromroots.md) · [`hermegauss`](hermegauss.md)
<!-- END GENERATED -->

Values of a 3-D HermiteE series on the Cartesian product of `x`, `y` and `z`, as `numpy.polynomial.hermite_e.hermegrid3d`.

## Details

- `x` — First coordinates.
- `y` — Second coordinates.
- `z` — Third coordinates.
- `c` — Coefficients `c[i][j][k]`.
- Returns the values, with the shape `[...x.shape, ...y.shape, ...z.shape]`.

## Examples

### Basic Examples

```ts
hermegrid3d(
  [1, 2],
  [2],
  [3],
  [
    [
      [1, 2],
      [3, 4],
    ],
    [
      [5, 6],
      [7, 8],
    ],
  ]
); // => [[[122]], [[207]]]
```

## See Also

[[`hermeadd`](hermeadd.md)](hermeadd.md), [[`hermesub`](hermesub.md)](hermesub.md), [[`hermemulx`](hermemulx.md)](hermemulx.md), [[`hermemul`](hermemul.md)](hermemul.md) of the same series family.
