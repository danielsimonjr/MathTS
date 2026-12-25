# sturmSequence

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/real-roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/real-roots.ts)

**Surfaces:** functions export

**Usage**

```ts
sturmSequence(coeffs: Coefficients): number[][]
```

**See Also:** [`descartesSignChanges`](../d-1/descartesSignChanges.md) · [`isolateRealRoots`](../i-2/isolateRealRoots.md) · [`realRoots`](../r-1/realRoots.md) · [`sturmRootCount`](sturmRootCount.md)
<!-- END GENERATED -->

Sturm chain of a polynomial, for exact real-root counting.

## Details

- [`coeffs`](../../cas/c-1/coeffs.md) — Ascending coefficient array; the chain runs by exact remainder sequences.

## Examples

### Basic Examples

```ts
sturmSequence([-1, 0, 1]).length; // => 3
```

## See Also

[`sturmRootCount`](sturmRootCount.md) uses the chain.
