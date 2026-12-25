# isolateRealRoots

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/polynomial/real-roots.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/polynomial/real-roots.ts)

**Surfaces:** functions export

**Usage**

```ts
isolateRealRoots(coeffs: readonly number[], opts?: IsolationOptions): Array<[number, number]>
isolateRealRoots(coeffs: VectorMatrix, opts?: IsolationOptions): OutputMatrix
isolateRealRoots(coeffs: Coefficients, opts?: IsolationOptions): Array<[number, number]> | OutputMatrix
```

**See Also:** [`descartesSignChanges`](../d-1/descartesSignChanges.md) · [`realRoots`](../r-1/realRoots.md) · [`sturmRootCount`](../s-3/sturmRootCount.md) · [`sturmSequence`](../s-3/sturmSequence.md)
<!-- END GENERATED -->

Disjoint isolating intervals, one per real root.

## Details

- [`coeffs`](../../cas/c-1/coeffs.md) — Ascending coefficient array.
- Returns bracketing intervals, one per distinct real root.

## Examples

### Basic Examples

```ts
isolateRealRoots([-1, 0, 1]).length; // => 2
```

## See Also

[`realRoots`](../r-1/realRoots.md) returns the values themselves.
