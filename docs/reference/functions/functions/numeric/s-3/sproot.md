# sproot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/dierckx-splines/spline-calculus.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/dierckx-splines/spline-calculus.ts)

**Surfaces:** functions export

**Usage**

```ts
sproot(tck: TckInput, mest?: number): number[]
sproot(tck: CurveTckInput, mest?: number): number[] | number[][]
sproot(tck: CurveTckInput, mest?: number): number[] | number[][]
```

**See Also:** [`spalde`](../s-2/spalde.md) · [`splantider`](../s-2/splantider.md) · [`splder`](../s-2/splder.md) · [`splinsert`](../s-2/splinsert.md) · [`splint`](../s-2/splint.md)
<!-- END GENERATED -->

Zeros of a spline inside its base interval (SciPy `sproot`).

## Details

- `sproot(tck, mest?)` returns the increasing zeros of the piecewise polynomial inside the base interval; a constant-zero interval has none, and exceeding the limit `mest` is an error rather than a truncated list.
- A cubic with at least 8 knots is expected; a curve answers one list per coordinate.

## Examples

### Basic Examples

The interpolant of cos vanishes at pi/2:

```ts
const r = splrep([0, 0.5, 1, 1.5, 2, 2.5, 3], [0, 0.5, 1, 1.5, 2, 2.5, 3].map(Math.cos), { s: 0 });
sproot(r); // => [1.570767568995818]
```

## See Also

[`fnzeros`](../f-2/fnzeros.md) is the MATLAB-named counterpart, and [`fnmin`](../f-2/fnmin.md) locates extrema.
