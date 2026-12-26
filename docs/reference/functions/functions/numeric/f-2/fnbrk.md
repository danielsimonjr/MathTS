# fnbrk

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/fn-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/fn-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
fnbrk(f: SplineForm, part?: string | readonly [number, number]): unknown
```

**See Also:** [`fn2fm`](fn2fm.md) · [`fnchg`](fnchg.md) · [`fncmb`](fncmb.md) · [`fnder`](fnder.md) · [`fndir`](fndir.md) · [`fnint`](fnint.md) · [`fnjmp`](fnjmp.md) · [`fnmin`](fnmin.md)
<!-- END GENERATED -->

Read or address a part of a spline form (MATLAB `fnbrk`).

## Details

- `fnbrk(f)` returns the whole part list of the form `f`; `fnbrk(f, 'breaks')`, `'coefs'`, `'order'`, `'dim'`, `'pieces'` or another part name reads one part.
- A `number` or `[a, b]` interval address switches to construction mode: `fnbrk` reassembles the form restricted to the addressed pieces or interval.
- Every form type — `pp`, `B`, rational and 2-D tensor — supports the same part names where they apply.

## Examples

### Basic Examples

```ts
fnbrk(spline([0, 1, 2, 3], [0, 1, 4, 9]), 'breaks'); // => [0, 1, 2, 3]
```

### Properties and Relations

Order and coefficient count travel with the form:

```ts
fnbrk(spline([0, 1, 2, 3], [0, 1, 4, 9]), 'order'); // => 4
```

## See Also

[`fnchg`](fnchg.md) writes parts back, and [`fn2fm`](fn2fm.md) converts between representations.
