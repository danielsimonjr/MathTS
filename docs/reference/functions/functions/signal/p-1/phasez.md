# phasez

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/system-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/system-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
phasez(b: RealVec | VectorMatrix, a: RealVec | VectorMatrix = [1], worN: number | RealVec = 512, opts?: DigitalResponseOptions): PhaseResponseResult
```

**See Also:** [`eqtflength`](../e/eqtflength.md) · [`filternorm`](../f-1/filternorm.md) · [`freqs`](../f-3/freqs.md) · [`freqz_sos`](../f-3/freqz_sos.md) · [`impz`](../i-3/impz.md) · [`impzlength`](../i-3/impzlength.md) · [`isallpass`](../i-3/isallpass.md) · [`isfir`](../i-3/isfir.md)
<!-- END GENERATED -->

Unwrapped phase of a digital filter.

## Details

- `phasez(b, a, n?, fs?)` returns `{ phi, w }`: the continuous unwrapped phase of the response (MATLAB `phasez`).

## Examples

### Basic Examples

```ts
phasez([1, 0.5], [1]).phi.length; // => 512
```

## See Also

[`phasedelay`](phasedelay.md) converts the phase to a delay.
