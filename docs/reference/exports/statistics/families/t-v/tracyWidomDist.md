# tracyWidomDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/numeric-families/tracy-widom.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/numeric-families/tracy-widom.ts)

**Surfaces:** functions export

**Usage**

```ts
tracyWidomDist(beta?: number): Distribution
```

<!-- END GENERATED -->

Tracy–Widom distribution.

## Details

- `beta` is the Dyson index: `1` (orthogonal), `2` (unitary, default) or `4` (symplectic).
- It is the limit law of the centered and scaled largest eigenvalue of a Gaussian random matrix.

## Examples

### Basic Examples

```ts
tracyWidomDist(2).cdf(-2); // => 0.4132241425051261
tracyWidomDist(2).mean; // => -1.771086807411602
```

## See Also

[`wignerSemicircleDist`](../w-z/wignerSemicircleDist.md), [`marchenkoPasturDist`](../m/marchenkoPasturDist.md), [`wishartDist`](../w-z/wishartDist.md), and [`gaussianOrthogonalMatrixDist`](../../random-objects/b-g/gaussianOrthogonalMatrixDist.md).
