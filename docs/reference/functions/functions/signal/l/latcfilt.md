# latcfilt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
latcfilt(k: RealVec | VectorMatrix, vOrX: RealVec | VectorMatrix, xArg?: RealVec | VectorMatrix, ziArg?: RealVec | VectorMatrix): LatticeFilterResult
```

**See Also:** [`eqtflength`](../e/eqtflength.md) · [`filternorm`](../f-1/filternorm.md) · [`freqs`](../f-3/freqs.md) · [`freqz_sos`](../f-3/freqz_sos.md) · [`impz`](../i-3/impz.md) · [`impzlength`](../i-3/impzlength.md) · [`isallpass`](../i-3/isallpass.md) · [`isfir`](../i-3/isfir.md)
<!-- END GENERATED -->

Filter with a lattice structure.

## Details

- `latcfilt(k, v?, x)` filters with the lattice FIR (one argument) or the lattice-ladder IIR, and returns `{ f, g, zf, zv }`: the two internal signals, and the final states of each (MATLAB `latcfilt`).

## Examples

### Basic Examples

```ts
latcfilt([0.5], [1, 2, 3]).zf; // => [3]
```

## See Also

[`tf2latc`](../t/tf2latc.md) produces the lattice of a transfer function.
