# balreal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/control/state-realizations/reduction.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/control/state-realizations/reduction.ts)

**Surfaces:** functions export

**Usage**

```ts
balreal(sys: LtiModelInput): BalancedRealizationResult
```

**See Also:** [`balred`](balred.md) · [`ctrbf`](ctrbf.md) · [`minreal`](../l-m/minreal.md) · [`modred`](../l-m/modred.md) · [`obsvf`](../n-o/obsvf.md) · [`sminreal`](../s-1/sminreal.md)
<!-- END GENERATED -->

Gramian-balanced realization of a stable minimal model.

## Details

- After the transformation `x_b = T x`, both Gramians equal `diag(g)`, where `g` holds the Hankel singular values.
- Returns `{ sys, g, T, Ti }`.
- The signs of the balanced states are not unique, so only the magnitudes are reproducible.
- The model must be stable.

## Examples

### Basic Examples

```ts
balreal(ss([[-1]], [[2]], [[1]], [[0]])).g; // => [1]
```

## See Also

[`balred`](balred.md), [`hsvd`](../e-h/hsvd.md), [`gram`](../e-h/gram.md).
