# residuez

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
residuez(b: RealVec | VectorMatrix, a: RealVec | VectorMatrix, tol = 1e-3): ResidueZResult
```

**See Also:** [`eqtflength`](../e/eqtflength.md) · [`filternorm`](../f-1/filternorm.md) · [`freqs`](../f-3/freqs.md) · [`freqz_sos`](../f-3/freqz_sos.md) · [`impz`](../i-3/impz.md) · [`impzlength`](../i-3/impzlength.md) · [`isallpass`](../i-3/isallpass.md) · [`isfir`](../i-3/isfir.md)
<!-- END GENERATED -->

Partial-fraction expansion in negative powers of z.

## Details

- `residuez(b, a, tol?)` expands `B(z^-1) / A(z^-1)` into residues `r` at the poles `p` with the direct-term polynomial `k`, matching `scipy.signal.residuez` and MATLAB `residuez`.

## Examples

### Basic Examples

```ts
const r = residuez([1, 2], [1, 0.5]);
r.p[0].re.toFixed(3); // => '-0.500'
```

## See Also

[`invresz`](../i-3/invresz.md) is the inverse form.
