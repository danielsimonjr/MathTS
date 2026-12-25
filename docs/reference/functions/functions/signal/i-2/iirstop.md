# iirstop

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/mathcad-iir.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/mathcad-iir.ts)

**Surfaces:** functions export

**Usage**

```ts
iirstop<O extends MathcadIirOutput = 'matrix'>(proto: MathcadPrototype, flow: number, fhigh: number, opts?: MathcadIirOptions<O>): MathcadIirResult<O>
```

**See Also:** [`cheby`](../c-1/cheby.md) · [`iirhigh`](iirhigh.md) · [`iirlow`](iirlow.md) · [`iirpass`](iirpass.md)
<!-- END GENERATED -->

Digital bandstop of the Mathcad mapping.

## Details

- `iirstop(proto, flow, fhigh, opts?)` maps the analog prototype to the digital bandstop of the two cutoffs (PTC Mathcad `iirstop`).
- The output forms are the section matrix by default, and `'ba'` or `'zpk'`.

## Examples

### Basic Examples

```ts
iirstop(buttap(2), 0.2, 0.4, { output: 'ba' }).b.length; // => 5
```

## See Also

[`iirpass`](../i-2/iirpass.md) passes the band instead.
