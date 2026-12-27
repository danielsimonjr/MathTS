# carlsonRK

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/carlson-complex.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/carlson-complex.ts)

**Surfaces:** functions export

**Usage**

```ts
carlsonRK(x: number, y: number): number
carlsonRK(x: number | Complex, y: number | Complex): number | Complex
carlsonRK(x: number | Complex, y: number | Complex): number | Complex
```

**See Also:** [`carlsonRE`](carlsonRE.md) · [`carlsonRG`](carlsonRG.md) · [`carlsonRM`](carlsonRM.md) · [`elliprg`](../e/elliprg.md)
<!-- END GENERATED -->

Complete elliptic integral of the first kind in Carlson's form, `RK(x, y) = 2/pi RF(x, y, 0)`.

## Details

- Mathematica `CarlsonRK`, with `RK(x, x) = 1/sqrt(x)`. `0` gives `Infinity`; a negative real argument gives `NaN`.

## Examples

### Basic Examples

```ts
carlsonRK(4, 4); // => 0.5000000000000001
```

## See Also

[`carlsonRG`](carlsonRG.md).
