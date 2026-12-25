# iirlow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/mathcad-iir.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/mathcad-iir.ts)

**Surfaces:** functions export

**Usage**

```ts
iirlow<O extends MathcadIirOutput = 'matrix'>(proto: MathcadPrototype, f: number, opts?: MathcadIirOptions<O>): MathcadIirResult<O>
```

**See Also:** [`cheby`](../c-1/cheby.md) · [`iirhigh`](iirhigh.md) · [`iirpass`](iirpass.md) · [`iirstop`](iirstop.md)
<!-- END GENERATED -->

Digital lowpass of the Mathcad mapping.

## Details

- `iirlow(proto, f, opts?)` maps the analog prototype (a section matrix, `{ b, a }` or `{ z, p, k }`) through the Tustin bilinear transform to the digital lowpass of the normalized frequency `f` in `(0, 0.5)` (PTC Mathcad `iirlow`).
- `{ output }` chooses the section matrix by default, or `'ba'` and `'zpk'`.

## Examples

### Basic Examples

```ts
iirlow(buttap(2), 0.25, { output: 'ba' }).b; // => [0.2928932188134524, 0.5857864376269049, 0.2928932188134524]
```

## See Also

[`iirhigh`](../i-2/iirhigh.md), [`iirpass`](../i-2/iirpass.md) and [`iirstop`](../i-2/iirstop.md) are the other band mappings.
