# cheby

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/mathcad-iir.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/mathcad-iir.ts)

**Surfaces:** functions export

**Usage**

```ts
cheby<O extends 'matrix' | 'ba' | 'zpk' = 'matrix'>(n: number, ripple: number, opts?: MathcadChebyOptions<O>): MathcadIirResult<O>
```

**See Also:** [`iirhigh`](../i-2/iirhigh.md) · [`iirlow`](../i-2/iirlow.md) · [`iirpass`](../i-2/iirpass.md) · [`iirstop`](../i-2/iirstop.md)
<!-- END GENERATED -->

Analog Chebyshev prototype (Mathcad).

## Details

- `cheby(n, ripple, opts?)` builds the order-`n` analog Chebyshev Type I prototype with the unit cutoff, as the section matrix by default, or `{ b, a }` with `output: 'ba'` and `{ z, p, k }` with `'zpk'` (PTC Mathcad `cheby(n, e)`).

## Examples

### Basic Examples

```ts
cheby(2, 1, { output: 'ba' }).b; // => [0.5000000000000001]
```

## See Also

[`iirlow`](../i-2/iirlow.md) and its siblings map this prototype to a digital filter.
