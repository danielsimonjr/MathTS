# digitalFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/filter-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/filter-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
digitalFilter(spec: DigitalFilterSpec): DigitalFilter
```

**See Also:** [`bandpass`](../b-1/bandpass.md) · [`bandstop`](../b-1/bandstop.md) · [`designfilt`](designfilt.md) · [`filtord`](../f-1/filtord.md) · [`highpass`](../g-h/highpass.md) · [`lowpass`](../l/lowpass.md)
<!-- END GENERATED -->

Digital filter object.

## Details

- `digitalFilter(spec)` wraps a filter specification in a `DigitalFilter` object: FIR taps `b` (or `coefficients`) with default denominator `[1]`, or an IIR with `b`, `a`, an optional second-order-section matrix `sos` with `gain`, or both.
- The optional `sampleRate` is in Hz (absent means normalized with Nyquist = 1), and `responseType` and `designMethod` are descriptive strings.
- The object carries the `filterOrder` and filters signals itself.

## Examples

### Basic Examples

```ts
const f = digitalFilter({ b: [1, 2, 3], a: [1, 0.5] });
f.filterOrder; // => 2
```

## See Also

[`filtord`](../f-1/filtord.md) reads the order of any filter form, and [`designfilt`](designfilt.md) builds the object from a declarative spec.
