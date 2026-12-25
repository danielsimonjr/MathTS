# ctrbf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/reduction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/reduction.ts)

**Surfaces:** functions export

**Usage**

```ts
ctrbf(A: ControlMatrixInput, B: ControlMatrixInput, C: ControlMatrixInput, tol?: number): StaircaseFormResult
```

**See Also:** [`balreal`](balreal.md) · [`balred`](balred.md) · [`minreal`](../l-m/minreal.md) · [`modred`](../l-m/modred.md) · [`obsvf`](../n-o/obsvf.md) · [`sminreal`](../s-1/sminreal.md)
<!-- END GENERATED -->

Controllability staircase form.

## Details

- Returns `{ Abar, Bbar, Cbar, T, k }` with `Abar = T A T^T`, `Bbar = T B` and `Cbar = C T^T`.
- The transformed pair `(Ac, Bc)` is controllable, and `T` is orthogonal.
- `k` reports the controllability index per step, and `tol` is the relative rank tolerance, which defaults to `10 n eps`.
- An uncontrollable first state gives the index list `[1]`.

## Examples

### Basic Examples

```ts
ctrbf(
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
).k; // => [1]
```

## See Also

[`obsvf`](../n-o/obsvf.md), [`minreal`](../l-m/minreal.md), [`sminreal`](../s-1/sminreal.md).
