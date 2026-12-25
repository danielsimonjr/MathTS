# carlsonRG

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/carlson-complex.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/carlson-complex.ts)

**Surfaces:** functions export

**Usage**

```ts
carlsonRG(x: number, y: number, z: number): number
carlsonRG(x: number | Complex, y: number | Complex, z: number | Complex): number | Complex
carlsonRG(x: number | Complex, y: number | Complex, z: number | Complex): number | Complex
```

**See Also:** [`carlsonRE`](carlsonRE.md) · [`carlsonRK`](carlsonRK.md) · [`carlsonRM`](carlsonRM.md) · [`elliprg`](../e/elliprg.md)
<!-- END GENERATED -->

Carlson's symmetric elliptic integral of the second kind `RG(x, y, z)`.

## Details

- DLMF chapter 19 (Mathematica `CarlsonRG`, SciPy `elliprg`): the duplication algorithm with a complex tail series. Real arguments give a number, complex ones a `Complex`.

## Examples

### Basic Examples

```ts
carlsonRG(0, 0, 2); // => 0.7071067811865476
elliprg(0, 0, 2); // => 0.7071067811865476
```

## See Also

[`carlsonRE`](carlsonRE.md), [`carlsonRK`](carlsonRK.md).
