# htrans

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/cas/integral-transforms/hilbert-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/cas/integral-transforms/hilbert-transforms.ts)

**Surfaces:** functions export

**Usage**

```ts
htrans(expr: string, t = 't', x = 'x'): string
```

**See Also:** [`InverseHilbertTransform`](../i-1/InverseHilbertTransform.md) · [`ihtrans`](../i-1/ihtrans.md)
<!-- END GENERATED -->

The Hilbert transform (MATLAB name).

## Details

- `htrans(expr, t?, x?)` computes the Hilbert transform `(1/pi) * PV integral of f(t)/(x - t) dt`; sines turn into shifted cosines, and the rules cover rational functions, Gaussians times polynomials, polynomials on a window and impulses.

## Examples

### Basic Examples

```ts
htrans('sin(t)', 't', 'x'); // => '-cos(x)'
```

## See Also

[`ihtrans`](../i-1/ihtrans.md), [`InverseHilbertTransform`](../i-1/InverseHilbertTransform.md), [`FourierTransform`](../f-2/FourierTransform.md).
