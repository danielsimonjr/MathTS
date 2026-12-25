# firwin2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/fir-design-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/fir-design-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
firwin2(numtaps: number, freq: RealVec, gain: RealVec, opts?: Firwin2Options): number[]
```

**See Also:** [`cfirpm`](../c-1/cfirpm.md) · [`fir1`](fir1.md) · [`fir2`](fir2.md) · [`fircls`](fircls.md) · [`fircls1`](fircls1.md) · [`firpm`](firpm.md) · [`firpmord`](firpmord.md) · [`firtype`](firtype.md)
<!-- END GENERATED -->

Window frequency-sampling FIR design (SciPy form).

## Details

- `firwin2(numtaps, freq, gain, opts?)` designs the FIR that matches the piecewise-linear response `(freq, gain)` under the window method (SciPy `firwin2`).
- `{ antisymmetric: true }` designs the odd type-3 or type-4 filter, `{ window }` names the weights and `{ fs }` scales the frequency grid.

## Examples

### Basic Examples

```ts
firwin2(10, [0, 0.5, 1], [1, 1, 0]).length; // => 10
```

## See Also

[`fir2`](fir2.md) is the MATLAB form of the same method.
