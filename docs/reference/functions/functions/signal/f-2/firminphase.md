# firminphase

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/equiripple/minimum-phase-factor.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/equiripple/minimum-phase-factor.ts)

**Surfaces:** functions export

**Usage**

```ts
firminphase(b: SignalInput, nz?: number): number[]
```

<!-- END GENERATED -->

Minimum-phase factor of a linear-phase FIR filter.

## Details

- `firminphase(b, nz?)` returns the factor `h` of about half the order with `conv(h, flip(h)) = b` and all zeros inside or on the unit circle (MATLAB `firminphase`).
- The amplitude of `b` must not be negative, and `nz` says which root count at the origin the factor takes.

## Examples

### Basic Examples

```ts
firminphase([1, 2, 1]).length; // => 2
```

## See Also

[`minimumPhase`](../m-1/minimumPhase.md) is the SciPy homomorphic form.
