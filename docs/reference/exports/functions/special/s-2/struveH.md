# struveH

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/struve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/struve.ts)

**Surfaces:** functions export

**Usage**

```ts
struveH(v: f64, z: f64): f64
```

**See Also:** [`struveL`](struveL.md)
<!-- END GENERATED -->

Struve function `H_v(z)`.

## Details

- Ascending series while its alternating terms do not cancel; for a large `z` the value is `Y_v(z) + K_v(z)` with the asymptotic `K_v` (DLMF 11.6.1). Real order, `z >= 0`.

## Examples

### Basic Examples

```ts
struveH(0, 1); // => 0.5686566270482879
```

## See Also

[`struveL`](struveL.md), [`itstruve0`](../i-2/itstruve0.md).
