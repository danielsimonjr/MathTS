# lfilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/filters/filter-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/filters/filter-design.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
lfilter(b: FilterInput, a: FilterInput, x: Vec): number[]
lfilter(b: FilterInput, a: FilterInput, x: VectorMatrix): OutputMatrix
lfilter(b: FilterInput, a: FilterInput, x: number[][], opts?: { axis?: number; }): number[][]
lfilter(b: FilterInput, a: FilterInput, x: Vec, zi: FilterInput | { zi: FilterInput; axis?: number; }): LfilterStateResult
lfilter(b: FilterInput, a: FilterInput, x: Vec, opts: { zi?: undefined; axis?: number; }): number[]
lfilter(b: FilterInput, a: FilterInput, x: VectorMatrix, zi: FilterInput | LfilterOptions): { y: OutputMatrix; zf: number[]; }
lfilter(b: FilterInput, a: FilterInput, x: unknown, ziOrOpts?: unknown): unknown
```

**See Also:** [`buttap`](../b-2/buttap.md) · [`butter`](../b-2/butter.md) · [`filtic`](../f-1/filtic.md) · [`firwin`](../f-2/firwin.md) · [`kaiserAtten`](../k/kaiserAtten.md) · [`kaiserBeta`](../k/kaiserBeta.md) · [`lfiltic`](lfiltic.md) · [`sinc`](../s-1/sinc.md)
<!-- END GENERATED -->

Filter data with a transfer function.

## Details

- `lfilter(b, a, x, ziOrOpts?)` implements the direct-form II transposed filter with numerator `b` and denominator `a` (`a[0] !== 0`).
- The fourth argument is the initial state `zi` or `{ zi?, axis? }`; with `zi` the result is `{ y, zf }`, where `zf` continues the sequence.
- A vector returns a vector; matrices and N-D arrays filter along the axis (default: the last).
- `filtic` builds the `zi` from past samples.

## Examples

### Basic Examples

```ts
lfilter([1, -0.5], [1], [1, 2, 3]); // => [1, 1.5, 2]
```

### Scope

```ts
const s = lfilter([1], [1, -1], [1, 1, 1], { zi: [1] });
s.y; // => [2, 3, 4]
```

### Applications

Continue a running sum across blocks. Pass the first block’s final state to the second block to keep the accumulated value.

```ts
const first = lfilter([1], [1, -1], [1, 2], { zi: [0] });
const next = lfilter([1], [1, -1], [3, 4], { zi: first.zf });
first.y; // => [1, 3]
next.y; // => [6, 10]
lfilter([1], [1, -1], [1, 2, 3, 4]); // => [1, 3, 6, 10]
```

## See Also

[`filtic`](../f-1/filtic.md) computes the initial state, and [`firwin`](../f-2/firwin.md) designs a filter for it.
