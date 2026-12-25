# realRoots

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/real-roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/real-roots.ts)

**Surfaces:** functions export

**Usage**

```ts
realRoots(coeffs: readonly number[], tol?: number): number[]
realRoots(coeffs: VectorMatrix, tol?: number): OutputMatrix
realRoots(coeffs: Coefficients, tol = 1e-10): number[] | OutputMatrix
```

**See Also:** [`descartesSignChanges`](../d-1/descartesSignChanges.md) · [`isolateRealRoots`](../i-2/isolateRealRoots.md) · [`sturmRootCount`](../s-3/sturmRootCount.md) · [`sturmSequence`](../s-3/sturmSequence.md)
<!-- END GENERATED -->

Real roots of a polynomial, sorted ascending.

## Details

- [`coeffs`](../../cas/c-1/coeffs.md) — Ascending coefficient array.

## Examples

### Basic Examples

```ts
realRoots([-1, 0, 1]); // => [-1, 1]
```

## See Also

[`isolateRealRoots`](../i-2/isolateRealRoots.md) brackets each root, [`sturmRootCount`](../s-3/sturmRootCount.md) counts them exactly.
