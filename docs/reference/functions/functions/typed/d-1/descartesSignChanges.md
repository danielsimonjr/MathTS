# descartesSignChanges

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/real-roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/real-roots.ts)

**Surfaces:** functions export

**Usage**

```ts
descartesSignChanges(coeffs: Coefficients): number
```

**See Also:** [`isolateRealRoots`](../i-2/isolateRealRoots.md) · [`realRoots`](../r-1/realRoots.md) · [`sturmRootCount`](../s-3/sturmRootCount.md) · [`sturmSequence`](../s-3/sturmSequence.md)
<!-- END GENERATED -->

Number of sign changes along the coefficient sequence (Descartes' rule of signs).

## Details

- [`coeffs`](../../cas/c-1/coeffs.md) — Ascending coefficient array.
- The change count bounds the number of positive real roots, with the same parity.

## Examples

### Basic Examples

```ts
descartesSignChanges([-1, 0, 1]); // => 1
```

## See Also

[`sturmRootCount`](../s-3/sturmRootCount.md) is the exact count.
