# cosdg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/elementary-helpers.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/elementary-helpers.ts)

**Surfaces:** functions export

**Usage**

```ts
cosdg(x: number): number
cosdg(x: Complex): Complex
cosdg(x: Fraction): number
cosdg(x: NumberTypedArray): Float64Array
cosdg(x: number[]): number[]
cosdg(x: number[][]): number[][]
cosdg(x: readonly ElementwiseLeaf[]): unknown[]
cosdg(x: DenseMatrix): DenseMatrix
cosdg(x: SparseMatrix): SparseMatrix
cosdg(x: TrigMatrix): TrigMatrix
cosdg(x: unknown): unknown
```

**See Also:** [`boxcox1p`](../b/boxcox1p.md) · [`boxcoxTransform`](../b/boxcoxTransform.md) · [`cosm1`](cosm1.md) · [`cotdg`](cotdg.md) · [`ellipkm1`](../e/ellipkm1.md) · [`exp10`](../e/exp10.md) · [`exprel`](../e/exprel.md) · [`factorialk`](../f-g/factorialk.md)
<!-- END GENERATED -->

Cosine of an angle given in degrees.

## Details

- `cosdg(x)` equals `Math.cos(x * PI / 180)`, but is exact at the multiples of 60 and 90: `cosdg(180)` is `-1` and `cosdg(90)` is `0`, not an epsilon.
- It is the `cosd` helper of the trigonometry package, re-exported here under the SciPy name `cosdg`.
- Accepts numbers, number arrays and `Float64Array`.

## Examples

### Basic Examples

```ts
cosdg(60); // => 0.5
cosdg(90); // => 0
cosdg(180); // => -1
cosdg(30); // => 0.8660254037844387
```

## See Also

[`cotdg`](cotdg.md).
