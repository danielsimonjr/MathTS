# music

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/linear-prediction/subspace-spectra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/linear-prediction/subspace-spectra.ts)

**Surfaces:** functions export

**Usage**

```ts
music(E: unknown, N: number): number[]
```

**See Also:** [`peig`](../p-1/peig.md) · [`pmusic`](../p-1/pmusic.md) · [`rooteig`](../r-1/rooteig.md) · [`rootmusic`](../r-1/rootmusic.md)
<!-- END GENERATED -->

MUSIC pseudospectrum from given eigenvectors.

## Details

- `music(E, N)` computes `1 / Σ |v_k^H e(f)|²` over the last `N` columns of the square matrix `E`, whose columns are eigenvectors sorted by decreasing eigenvalue.
- The result is the pseudospectrum at the `floor(n / 2) + 1` frequencies `k / n` cycles per sample, for an `n`-row matrix `E`.
- The height of a peak marks a frequency; it is not a power.

## Examples

### Basic Examples

```ts
music(
  [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  1
); // => [1, 1]
```

## See Also

[`pmusic`](../p-1/pmusic.md) estimates the eigenvectors from a signal itself, and [`peig`](../p-1/peig.md) weights the noise eigenvectors by the reciprocal eigenvalues.
