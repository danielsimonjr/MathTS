# designfilt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/filter-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/filter-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
designfilt(response: DesignfiltResponse, opts: DesignfiltOptions): DigitalFilter
```

**See Also:** [`bandpass`](../b-1/bandpass.md) · [`bandstop`](../b-1/bandstop.md) · [`digitalFilter`](digitalFilter.md) · [`filtord`](../f-1/filtord.md) · [`highpass`](../g-h/highpass.md) · [`lowpass`](../l/lowpass.md)
<!-- END GENERATED -->

Design a filter from a declarative response spec.

## Details

- `designfilt(response, opts)` builds a `DigitalFilter` from a response type such as `'lowpassiir'` or `'bandpassfir'` and a specification object, matching MATLAB `designfilt`.
- IIR designs are fixed order or minimum order with `butter`, `cheby1`, `cheby2` and `ellip`; FIR designs use `equiripple`, `kaiserwin`, `ls` or `window`.
- The options accept MATLAB PascalCase (`FilterOrder`, `CutoffFrequency`) and camelCase names alike.

## Examples

### Basic Examples

```ts
const f = designfilt('lowpassfir', { FilterOrder: 4, CutoffFrequency: 0.4 });
f.b.length; // => 5
```

## See Also

[`butter`](../b-2/butter.md) is the plain IIR call, and [`firwin`](../f-2/firwin.md) the plain FIR call.
