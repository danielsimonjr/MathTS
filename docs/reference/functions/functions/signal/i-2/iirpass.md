# iirpass

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/mathcad-iir.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/mathcad-iir.ts)

**Surfaces:** functions export

**Usage**

```ts
iirpass<O extends MathcadIirOutput = 'matrix'>(proto: MathcadPrototype, flow: number, fhigh: number, opts?: MathcadIirOptions<O>): MathcadIirResult<O>
```

**See Also:** [`cheby`](../c-1/cheby.md) · [`iirhigh`](iirhigh.md) · [`iirlow`](iirlow.md) · [`iirstop`](iirstop.md)
<!-- END GENERATED -->

Digital bandpass of the Mathcad mapping.

## Details

- `iirpass(proto, flow, fhigh, opts?)` maps the analog prototype to the digital bandpass of the two cutoffs with `flow < fhigh < 0.5` (PTC Mathcad `iirpass`).
- The output forms are the section matrix by default, and `'ba'` or `'zpk'`.

## Examples

### Basic Examples

```ts
iirpass(buttap(2), 0.2, 0.4, { output: 'ba' }).b.length; // => 5
```

## See Also

[`iirstop`](../i-2/iirstop.md) removes the band instead.
