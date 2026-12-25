# invresz

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/partial-fractions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/partial-fractions.ts)

**Surfaces:** functions export

**Usage**

```ts
invresz(r: readonly ComplexRootInput[] | Float64Array, p: readonly ComplexRootInput[] | Float64Array, k: readonly ComplexRootInput[] | Float64Array = [], tolOrOpts?: number | RootGroupOptions, rtype?: RootReduction): InvresResult
```

**See Also:** [`invres`](invres.md) · [`normalizeTransferFunction`](../n-o/normalizeTransferFunction.md) · [`uniqueRoots`](../u-v/uniqueRoots.md)
<!-- END GENERATED -->

Partial fractions to a digital transfer function.

## Details

- `invresz(r, p, k, tol?, rtype?)` assembles `b(z) / a(z)` from the residues at the poles plus the direct term, in powers of `z^-1` (the inverse of `residuez`).

## Examples

### Basic Examples

```ts
invresz([-3], [-0.5], [4]).a; // => [1, 0.5]
```

## See Also

[`residuez`](../r-1/residuez.md) is the opposite direction.
