# polyint

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/power-series.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/power-series.ts)

**Surfaces:** functions export

**Usage**

```ts
polyint(c: readonly number[] | Float64Array, mOrOptions?: number | PolyIntOptions, k?: number | readonly number[], lbnd?: number, scl?: number, axis?: 0 | 1): number[]
polyint(c: VectorMatrix, mOrOptions?: number | PolyIntOptions, k?: number | readonly number[], lbnd?: number, scl?: number, axis?: 0 | 1): OutputMatrix
polyint(c: readonly (readonly number[])[], mOrOptions?: number | PolyIntOptions, k?: number | readonly number[], lbnd?: number, scl?: number, axis?: 0 | 1): number[][]
polyint(c: RealVectorInput | readonly (readonly number[])[], mOrOptions?: number | PolyIntOptions, k?: number | readonly number[], lbnd?: number, scl?: number, axis?: 0 | 1): number[] | number[][] | OutputMatrix
```

**See Also:** [`conv`](../c-3/conv.md) · [`deconv`](../d-1/deconv.md) · [`polycompanion`](polycompanion.md) · [`polydiv`](polydiv.md) · [`polyline`](polyline.md) · [`polymulx`](polymulx.md) · [`polypow`](polypow.md) · [`polysub`](../p-3/polysub.md)
<!-- END GENERATED -->

Integrate a polynomial `m` times with per-step constant, lower bound, and scale controls.

## Details

- `c` — Ascending coefficient array.
- `m`, `k`, `lbnd`, `scl` — Order, integration constant, lower bound, and scale; positional or via an options object.

## Examples

### Basic Examples

```ts
polyint([1, 2]); // => [0, 1, 1]
polyint([1, 2, 3], 1, 5, 1, 2); // => [-1, 2, 2, 2]
```

## See Also

[[`polyder`](polyder.md)](polyder.md) differentiates.
