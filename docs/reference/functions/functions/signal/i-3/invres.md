# invres

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/partial-fractions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/partial-fractions.ts)

**Surfaces:** functions export

**Usage**

```ts
invres(r: readonly ComplexRootInput[] | Float64Array, p: readonly ComplexRootInput[] | Float64Array, k: readonly ComplexRootInput[] | Float64Array = [], tolOrOpts?: number | RootGroupOptions, rtype?: RootReduction): InvresResult
```

**See Also:** [`invresz`](invresz.md) · [`normalizeTransferFunction`](../n-o/normalizeTransferFunction.md) · [`uniqueRoots`](../u-v/uniqueRoots.md)
<!-- END GENERATED -->

Partial fractions to an analog transfer function.

## Details

- `invres(r, p, k, tol?, rtype?)` assembles `b(s) / a(s)` from the residues `r` at the poles `p` plus the polynomial `k` in positive powers of `s` (SciPy `invres`).

## Examples

### Basic Examples

```ts
invres([1], [-1], [0]).b; // => [1]
```

## See Also

[`residuez`](../r-1/residuez.md) is the z-domain inverse of the same form.
