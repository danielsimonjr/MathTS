# lfilterZi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/signal-filter-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/signal-filter-extra.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
lfilterZi(a: number[], b: number[]): number[]
lfilterZi(a: VectorMatrix, b: VectorMatrix | Vec): OutputMatrix
lfilterZi(a: Vec, b: VectorMatrix): OutputMatrix
```

**See Also:** [`decimate`](../d-1/decimate.md) · [`filtfilt`](../f-1/filtfilt.md) · [`hilbert`](../g-h/hilbert.md) · [`sosfiltfilt`](../s-2/sosfiltfilt.md)
<!-- END GENERATED -->

Steady-state conditions of `lfilter`.

## Details

- `lfilterZi(b, a)` solves `(I - A^T) zi = B` for the direct-form II transposed companion matrix, which leaves a constant input unchanged at the boundary (`scipy.signal.lfilter_zi`).

## Examples

### Basic Examples

```ts
lfilterZi([1], [1, -0.5]); // => [1]
```

## See Also

[`filtfilt`](../f-1/filtfilt.md) uses it at both ends.
