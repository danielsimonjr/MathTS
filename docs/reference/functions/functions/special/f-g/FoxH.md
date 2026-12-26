# FoxH

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/meijer-fox.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/meijer-fox.ts)

**Surfaces:** functions export

**Usage**

```ts
FoxH(aPairs: FoxHParamPair, bPairs: FoxHParamPair, z: number): number
```

**See Also:** [`MeijerG`](../m-1/MeijerG.md) · [`meijerG`](../m-1/meijerG-2.md)
<!-- END GENERATED -->

Fox H-function `H_{p,q}^{m,n}(z)`.

## Details

- Wolfram `FoxH` with the nested-pair convention: `FoxH([[[a1, A1], ...], [ ...]], [[[b1, B1], ...], [ ...]], z)`, the four lists holding `(a_n, A_n)` pairs, the rest of the upper parameters, the `(b_m, B_m)` pairs and the rest of the lower ones. Scaling parameters must be positive and `z` a finite positive real.
- All scaling parameters 1 reduce it to `MeijerG`.

## Examples

### Basic Examples

```ts
FoxH([[[1, 1]], []], [[[1, 1]], []], 2); // => 0.666666666666667
```

## See Also

[`meijerG`](../m-1/meijerG-2.md).
