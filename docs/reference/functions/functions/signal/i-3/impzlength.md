# impzlength

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
impzlength(bOrSos: RealVec | VectorMatrix | readonly (readonly number[])[], a: RealVec | VectorMatrix = [1], tol = 5e-5): number
```

**See Also:** [`eqtflength`](../e/eqtflength.md) · [`filternorm`](../f-1/filternorm.md) · [`freqs`](../f-3/freqs.md) · [`freqz_sos`](../f-3/freqz_sos.md) · [`impz`](impz.md) · [`isallpass`](isallpass.md) · [`isfir`](isfir.md) · [`islinphase`](islinphase.md)
<!-- END GENERATED -->

Effective length of an impulse response.

## Details

- `impzlength(b, a, tol?)` estimates the number of samples after which the tail of the impulse response no longer matters (MATLAB `impzlength`).

## Examples

### Basic Examples

```ts
impzlength([1], [1, -0.5]); // => 15
```

## See Also

[`impz`](impz.md) uses this length by default.
