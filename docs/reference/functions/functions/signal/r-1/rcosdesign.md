# rcosdesign

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/fir-design-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/fir-design-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
rcosdesign(beta: number, span: number, sps: number, shape: 'sqrt' | 'normal' = 'sqrt'): number[]
```

**See Also:** [`cfirpm`](../c-1/cfirpm.md) · [`fir1`](../f-2/fir1.md) · [`fir2`](../f-2/fir2.md) · [`fircls`](../f-2/fircls.md) · [`fircls1`](../f-2/fircls1.md) · [`firpm`](../f-2/firpm.md) · [`firpmord`](../f-2/firpmord.md) · [`firtype`](../f-2/firtype.md)
<!-- END GENERATED -->

Raised-cosine pulse-shaping FIR design.

## Details

- `rcosdesign(beta, span, sps, shape?)` returns the `span · sps + 1` symmetric taps of unit energy for the roll-off `beta` (MATLAB `rcosdesign`).
- `shape` is `'sqrt'` for the square-root raised cosine; `span · sps` must be even.

## Examples

### Basic Examples

```ts
rcosdesign(0.25, 4, 4).length; // => 17
```

## See Also

[`gaussdesign`](../g-h/gaussdesign.md) is the Gaussian shaping filter.
