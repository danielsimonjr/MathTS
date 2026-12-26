# createCompare

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/bridge/matrix-factories/ordering/compare.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/bridge/matrix-factories/ordering/compare.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
createCompare(scope: Record<string, unknown>): TypedFunction
```

<!-- END GENERATED -->

Factory that creates the `compare` typed function (returns `1`, `-1`, or `0`).

## Details

- Takes a scope with dependencies `typed`, `config`, `matrix`, `BigNumber`, `Fraction`, and `DenseMatrix`.
- The produced `compare` returns `1` when `x > y`, `-1` when `x < y`, and `0` when the relative difference is within the configured `relTol`/`absTol`.
- Strings compare by numeric value; matrices compare element-wise.

## Examples

### Basic Examples

```ts
const config = { relTol: 1e-12, absTol: 1e-15 };
const compare = createCompare({ typed, config, matrix, BigNumber, Fraction, DenseMatrix });
compare(6, 1); // => 1
compare(2, 3); // => -1
compare(7, 7); // => 0
```

## See Also

[`createLarger`](createLarger.md), [`createSmaller`](createSmaller.md), and [`createSmallerEq`](createSmallerEq.md).
