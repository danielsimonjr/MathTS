# iirhigh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/mathcad-iir.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/mathcad-iir.ts)

**Surfaces:** functions export

**Usage**

```ts
iirhigh<O extends MathcadIirOutput = 'matrix'>(proto: MathcadPrototype, f: number, opts?: MathcadIirOptions<O>): MathcadIirResult<O>
```

**See Also:** [`cheby`](../c-1/cheby.md) · [`iirlow`](iirlow.md) · [`iirpass`](iirpass.md) · [`iirstop`](iirstop.md)
<!-- END GENERATED -->

Digital highpass of the Mathcad mapping.

## Details

- `iirhigh(proto, f, opts?)` maps the analog prototype to the digital highpass of the normalized cutoff `f` in `(0, 0.5)`, as the section matrix or one of the output forms (PTC Mathcad `iirhigh`).

## Examples

### Basic Examples

```ts
iirhigh(buttap(2), 0.25, { output: 'ba' }).b; // => [0.2928932188134525, -0.585786437626905, 0.2928932188134525]
```

## See Also

[`iirlow`](../i-2/iirlow.md) is the lowpass mapping.
