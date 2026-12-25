# ccepstrum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/cepstrum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/cepstrum.ts)

**Surfaces:** functions export

**Usage**

```ts
ccepstrum(A: readonly number[] | Float64Array): number[]
ccepstrum(A: readonly (readonly number[])[]): number[][]
ccepstrum(A: unknown): number[] | number[][]
```

**See Also:** [`cceps`](cceps.md) · [`cepstrogramArray`](cepstrogramArray.md) · [`cepstrum`](cepstrum.md) · [`cepstrumArray`](cepstrumArray.md) · [`icceps`](../i-1/icceps.md) · [`rceps`](../r-1/rceps.md)
<!-- END GENERATED -->

Complex cepstrum of a vector or matrix columns.

## Details

- `ccepstrum(A)` computes the complex cepstrum with the phase left unwrapped, matching PTC Mathcad `ccepstrum(A)`.
- A 1-D vector gives a vector; a 2-D matrix processes its columns.

## Examples

### Basic Examples

```ts
ccepstrum([1, 2, 3, 4]); // => [1.2687934538084569, 0.009660396409800986, 0.22907268296853878, 0.7950585598072493]
```

## See Also

[`cceps`](cceps.md) also removes the circular delay, and [`cepstrum`](cepstrum.md) is the real cepstrum.
