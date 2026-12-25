# filternorm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
filternorm(b: RealVec | VectorMatrix, a: RealVec | VectorMatrix = [1], pnorm: 2 | number | 'inf' | 'Inf' = 2, tol = 1e-8): number
```

**See Also:** [`eqtflength`](../e/eqtflength.md) · [`freqs`](../f-3/freqs.md) · [`freqz_sos`](../f-3/freqz_sos.md) · [`impz`](../i-3/impz.md) · [`impzlength`](../i-3/impzlength.md) · [`isallpass`](../i-3/isallpass.md) · [`isfir`](../i-3/isfir.md) · [`islinphase`](../i-3/islinphase.md)
<!-- END GENERATED -->

Norm of a digital filter.

## Details

- `filternorm(b, a, pnorm?, tol?)` computes the `L2` norm (`pnorm = 2`, default), by the exact lattice-ladder Parseval identity, or the `Linf` norm on a dense grid, matching MATLAB `filternorm`.

## Examples

### Basic Examples

```ts
filternorm([1], [1, -0.5], 2); // => 1.1547005383792515
```

## See Also

[`scaleFilterSections`](../s-1/scaleFilterSections.md) scales SOS sections to a given norm.
