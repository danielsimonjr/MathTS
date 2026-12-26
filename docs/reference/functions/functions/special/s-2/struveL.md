# struveL

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/struve.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/struve.ts)

**Surfaces:** functions export

**Usage**

```ts
struveL(v: f64, z: f64): f64
```

**See Also:** [`struveH`](struveH.md)
<!-- END GENERATED -->

Modified Struve function `L_v(z)`.

## Details

- An all-positive ascending series (DLMF 11.2.2), so the whole range is well conditioned.

## Examples

### Basic Examples

```ts
struveL(0, 1); // => 0.7102431859378909
```

## See Also

[`struveH`](struveH.md).
