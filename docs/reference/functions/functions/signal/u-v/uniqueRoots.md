# uniqueRoots

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/partial-fractions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/partial-fractions.ts)

**Surfaces:** functions export

**Usage**

```ts
uniqueRoots(p: readonly ComplexRootInput[] | Float64Array, tol: number = 1e-3, rtype: RootReduction = 'min'): UniqueRootsResult
```

**See Also:** [`invres`](../i-3/invres.md) · [`invresz`](../i-3/invresz.md) · [`normalizeTransferFunction`](../n-o/normalizeTransferFunction.md)
<!-- END GENERATED -->

Group close roots.

## Details

- `uniqueRoots(p, tol?, rtype?)` groups the roots that lie within `tol` and returns `{ unique, multiplicity }`, with the representative of each group (the `'min'` by default) and how many members it has (SciPy `unique_roots`).

## Examples

### Basic Examples

```ts
const u = uniqueRoots([-1, -1, 0.5]);
u.unique.length; // => 2
```

## See Also

[`residuez`](../r-1/residuez.md) needs the multiplicities for repeated poles.
