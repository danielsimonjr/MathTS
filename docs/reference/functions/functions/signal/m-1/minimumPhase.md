# minimumPhase

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/fir-2d-minimum-phase.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/fir-2d-minimum-phase.ts)

**Surfaces:** functions export

**Usage**

```ts
minimumPhase(h: RealVec, methodOrOpts?: 'homomorphic' | 'hilbert' | MinimumPhaseOptions): number[]
```

**See Also:** [`firwin2d`](../f-2/firwin2d.md)
<!-- END GENERATED -->

Minimum-phase form of a linear-phase FIR filter.

## Details

- `minimumPhase(h, opts?)` converts the linear-phase filter to minimum phase by the homomorphic method (SciPy `minimum_phase`).
- With `half: true` (default) the result has `ceil(h.length / 2)` taps and the magnitude `sqrt(|H|)`; apply it as the factor `h` with `conv(h, flip(h)) = original`.

## Examples

### Basic Examples

```ts
minimumPhase([1, 2, 1]).length; // => 2
```

## See Also

[`firminphase`](../f-2/firminphase.md) is the MATLAB form of the same factorization.
