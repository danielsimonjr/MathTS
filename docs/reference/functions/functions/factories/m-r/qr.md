# qr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-06.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-06.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
qr(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
qr(...args: unknown[]): unknown
```

**See Also:** [`distance`](../d-h/distance.md) · [`dotPow`](../d-h/dotPow.md) · [`partitionSelect`](partitionSelect.md) · [`range`](range.md)
<!-- END GENERATED -->

QR decomposition of a matrix.

## Details

- The result is `{ Q, R }` with the orthonormal `Q` and the upper triangular `R`; the product `Q·R` is the input.
- An array input returns plain array factors, a matrix input matrix factors with `.toArray()`; the storage of the input carries over.
- Large numeric square matrices take the accelerated native path; small and typed inputs run the pure factory path.

## Examples

### Basic Examples

```ts
const { Q, R } = qr([
  [1, 2],
  [3, 4],
]);
Q; // => [[0.316227766016838,0.9486832980505138],[0.9486832980505138,-0.316227766016838]]
R; // => [[3.162277660168379,4.427188724235731],[0,0.6324555320336751]]
```

## See Also

[`lup`](../i-l/lup.md) is the pivoted LU of the same tier, and [`schur`](../s-t/schur.md) carries the orthonormal decomposition further.
