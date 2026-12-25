# yulewalk

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/fir-design-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/fir-design-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
yulewalk(n: number, f: RealVec, m: RealVec): BaFilter
```

**See Also:** [`cfirpm`](../c-1/cfirpm.md) · [`fir1`](../f-2/fir1.md) · [`fir2`](../f-2/fir2.md) · [`fircls`](../f-2/fircls.md) · [`fircls1`](../f-2/fircls1.md) · [`firpm`](../f-2/firpm.md) · [`firpmord`](../f-2/firpmord.md) · [`firtype`](../f-2/firtype.md)
<!-- END GENERATED -->

Recursive IIR design to a magnitude response.

## Details

- `yulewalk(n, f, m)` fits the order-`n` IIR filter to the piecewise-linear magnitude response `(f, m)` on `[0, 1]`, by cepstral minimum-phase factorization, modified Yule-Walker denominator estimation, `polystab` stabilization and a least-squares numerator fit (MATLAB `yulewalk`).
- The result is `{ b, a }`.

## Examples

### Basic Examples

```ts
yulewalk(4, [0, 0.5, 1], [1, 0.5, 0]).a.length; // => 5
```

## See Also

[`fir2`](../f-2/fir2.md) fits the FIR form of the same response.
