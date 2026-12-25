# eqtflength

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
eqtflength(b: RealVec | VectorMatrix, a: RealVec | VectorMatrix): EqTfLengthResult
```

**See Also:** [`filternorm`](../f-1/filternorm.md) · [`freqs`](../f-3/freqs.md) · [`freqz_sos`](../f-3/freqz_sos.md) · [`impz`](../i-3/impz.md) · [`impzlength`](../i-3/impzlength.md) · [`isallpass`](../i-3/isallpass.md) · [`isfir`](../i-3/isfir.md) · [`islinphase`](../i-3/islinphase.md)
<!-- END GENERATED -->

Equal-length transfer function vectors.

## Details

- `eqtflength(b, a)` pads `b` and `a` with trailing zeros to one length and strips common trailing zeros, returning `{ b, a, n, m }` with the effective degrees (MATLAB `eqtflength`).

## Examples

### Basic Examples

```ts
const e = eqtflength([1, 2, 1], [1, -0.5]);
e.n; // => 2
```

## See Also

[`tf2sos`](../t/tf2sos.md) needs equal-length vectors to factor a filter.
