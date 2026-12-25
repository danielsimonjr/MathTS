# ellipord

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/iir-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/iir-design.ts)

**Surfaces:** functions export

**Usage**

```ts
ellipord(wp: number, ws: number, gpass: number, gstop: number, analogOrOpts?: boolean | IirOrdOptions, fs?: number): { N: number; Wn: number }
ellipord(wp: readonly [number, number], ws: readonly [number, number], gpass: number, gstop: number, analogOrOpts?: boolean | IirOrdOptions, fs?: number): { N: number; Wn: [number, number] }
ellipord(wp: number | readonly [number, number], ws: number | readonly [number, number], gpass: number, gstop: number, analogOrOpts?: boolean | IirOrdOptions, fs?: number): { N: number; Wn: number | [number, number] }
```

**See Also:** [`bilinear`](../b-1/bilinear.md) · [`buttord`](../b-2/buttord.md) · [`cheb1ap`](../c-1/cheb1ap.md) · [`cheb1ord`](../c-1/cheb1ord.md) · [`cheb2ap`](../c-1/cheb2ap.md) · [`cheb2ord`](../c-1/cheb2ord.md) · [`cheby1`](../c-1/cheby1.md) · [`cheby2`](../c-1/cheby2.md)
<!-- END GENERATED -->

Minimum elliptic filter order for a specification.

## Details

- `ellipord(wp, ws, gpass, gstop, analogOrOpts?, fs?)` returns `{ N, Wn }` for the smallest elliptic (Cauer) filter meeting the specification, matching `scipy.signal.ellipord`.
- The edges and options follow those of `buttord`.

## Examples

### Basic Examples

```ts
ellipord(0.2, 0.4, 3, 20).N; // => 2
```

## See Also

[`ellip`](ellip.md) designs the filter.
