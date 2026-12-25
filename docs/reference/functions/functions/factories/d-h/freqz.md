# freqz

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-13.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-13.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
freqz(b: number[] | Float64Array<ArrayBufferLike> | Matrix<MathNumericType> | { ...; }, a?: number[] | ... 2 more ... | { ...; }): FrequencyResponse
freqz(b: number[] | Float64Array<ArrayBufferLike> | Matrix<MathNumericType> | { ...; }, a: number[] | ... 2 more ... | { ...; }, wOrOpts?: (number[] | ... 2 more ... | { ...; }) ...
freqz(name: string, signatures: { [x: string]: (...args: never[]) => unknown; } | TypedFunction, ...moreSignatures: Array<{ [x: string]: (...args: never[]) => unknown; } | import("@daniel...
freqz(...args: unknown[]): unknown
```

**See Also:** [`column`](../a-c/column.md) · [`cross`](../a-c/cross.md) · [`csChol`](../a-c/csChol.md) · [`csLu`](../a-c/csLu.md) · [`csSpsolve`](../a-c/csSpsolve.md) · [`diff`](diff.md) · [`indexFn`](../i-l/indexFn.md) · [`intersect`](../i-l/intersect.md)
<!-- END GENERATED -->

Frequency response `H(e^{jw}) = B(e^{jw}) / A(e^{jw})` of a digital filter.

## Details

- The result is `{ h, w }`: `w` holds the angular frequencies in rad/sample (or Hz when `fs` is given) and `h` the complex response at each one.
- Default is 512 points in `[0, pi)`. `freqz(b, a, n)` samples `n` points, `freqz(b, a, w)` evaluates at the explicit frequency vector `w`, and the option object carries `worN` (count or vector), `whole` (`0..2pi`), `fs` and `includeNyquist`.
- The call forms of `freqz(b, a, n, 'whole', fs)` and the option object are the same surface as SciPy's `scipy.signal.freqz` and MATLAB's `freqz`; a wrong `whole` flag value throws.
- When `worN` is an integer it is validated against the allocation budget before the grid is built.

## Examples

### Basic Examples

```ts
const r = freqz([1], [1], [0.25]);
r.w; // => [0.25]
r.h[0].toString(); // => "1"
freqz([1], [1], { worN: 2 }).h.map((z) => z.toString()); // => ["1", "1"]
```

## See Also

[`fft`](fft.md) computes the spectrum of a sequence from the same DFT machinery.
