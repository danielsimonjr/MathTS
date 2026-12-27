# carlsonRE

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/carlson-complex.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/carlson-complex.ts)

**Surfaces:** functions export

**Usage**

```ts
carlsonRE(x: number, y: number): number
carlsonRE(x: number | Complex, y: number | Complex): number | Complex
carlsonRE(x: number | Complex, y: number | Complex): number | Complex
```

**See Also:** [`carlsonRG`](carlsonRG.md) · [`carlsonRK`](carlsonRK.md) · [`carlsonRM`](carlsonRM.md) · [`elliprg`](../e/elliprg.md)
<!-- END GENERATED -->

Complete elliptic integral of the second kind in Carlson's form, `RE(x, y) = 4/pi RG(x, y, 0)`.

## Details

- Mathematica `CarlsonRE`, with `RE(x, x) = sqrt(x)`. A negative real argument gives `NaN`.

## Examples

### Basic Examples

```ts
carlsonRE(1, 1); // => 0.9999999999999999
```

## See Also

[`carlsonRG`](carlsonRG.md).
