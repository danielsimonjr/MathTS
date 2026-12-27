# obsvf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/reduction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/reduction.ts)

**Surfaces:** functions export

**Usage**

```ts
obsvf(A: ControlMatrixInput, B: ControlMatrixInput, C: ControlMatrixInput, tol?: number): StaircaseFormResult
```

**See Also:** [`balreal`](../a-c/balreal.md) · [`balred`](../a-c/balred.md) · [`ctrbf`](../a-c/ctrbf.md) · [`minreal`](../l-m/minreal.md) · [`modred`](../l-m/modred.md) · [`sminreal`](../s-1/sminreal.md)
<!-- END GENERATED -->

Observability staircase form.

## Details

- Returns `{ Abar, Bbar, Cbar, T, k }` with `Abar = T A T^T` and `Cbar = C T^T`.
- The transformed pair `(Co, Ao)` is observable, and `T` is orthogonal.
- `k` reports the observability index per step, and `tol` is the relative rank tolerance, which defaults to `10 n eps`.
- The index list reports one entry per observable step; for a two-state model whose states are all observable it is `[2]`.

## Examples

### Basic Examples

```ts
obsvf(
  [
    [1, 1],
    [4, -2],
  ],
  [
    [1, -1],
    [1, -1],
  ],
  [
    [1, 0],
    [0, 1],
  ]
).k; // => [2]
```

## See Also

[`ctrbf`](../a-c/ctrbf.md), [`minreal`](../l-m/minreal.md), [`sminreal`](../s-1/sminreal.md).
