# findfreqs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/systems/zpk-responses.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/systems/zpk-responses.ts)

**Surfaces:** functions export

**Usage**

```ts
findfreqs(num: RealVec, den: RealVec, N: number, kind?: 'ba'): number[]
findfreqs(zeros: readonly ComplexRootInput[], poles: readonly ComplexRootInput[], N: number, kind: 'zp'): number[]
findfreqs(num: RealVec | readonly ComplexRootInput[], den: RealVec | readonly ComplexRootInput[], N: number, kind: FindfreqsKind = 'ba'): number[]
```

**See Also:** [`freqsZpk`](../f-3/freqsZpk.md) · [`freqzZpk`](../f-3/freqzZpk.md) · [`sos2zpk`](../s-2/sos2zpk.md)
<!-- END GENERATED -->

Frequency grid of an analog response.

## Details

- `findfreqs(num, den, N, kind?)` lays out a logarithmic grid of `N` angular frequencies that spans a decade below the slowest pole or zero to a decade above the fastest (SciPy `findfreqs`).

## Examples

### Basic Examples

```ts
findfreqs([1], [1, 1], 5).length; // => 5
```

## See Also

[`freqs`](../f-3/freqs.md) evaluates its response on such a grid.
