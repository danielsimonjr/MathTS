# cepstrum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/cepstrum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/cepstrum.ts)

**Surfaces:** functions export

**Usage**

```ts
cepstrum(v: readonly number[] | Float64Array): number[]
cepstrum(v: readonly (readonly number[])[]): number[][]
cepstrum(v: unknown): number[] | number[][]
```

**See Also:** [`cceps`](cceps.md) · [`ccepstrum`](ccepstrum.md) · [`cepstrogramArray`](cepstrogramArray.md) · [`cepstrumArray`](cepstrumArray.md) · [`icceps`](../i-1/icceps.md) · [`rceps`](../r-1/rceps.md)
<!-- END GENERATED -->

Real cepstrum of a vector or matrix columns.

## Details

- `cepstrum(v)` computes `Re(IFFT(log(|FFT(v)|)))`, matching PTC Mathcad `cepstrum(v)`.
- A 1-D vector gives a vector; a 2-D matrix processes its columns.
- It delegates to `rceps`.

## Examples

### Basic Examples

```ts
cepstrum([1, 2, 3, 4]); // => [1.2687934538084569, 0.4023594781085251, 0.22907268296853878, 0.4023594781085251]
```

## See Also

[`rceps`](../r-1/rceps.md) adds the minimum-phase reconstruction, and [`ccepstrum`](ccepstrum.md) keeps the phase.
