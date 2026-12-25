# filtord

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/filter-objects.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/filter-objects.ts)

**Surfaces:** functions export

**Usage**

```ts
filtord(bOrSosOrFilter: DigitalFilter | Vec | NativeMatrixInput<readonly (readonly number[])[]>, a?: Vec): number
```

**See Also:** [`bandpass`](../b-1/bandpass.md) · [`bandstop`](../b-1/bandstop.md) · [`designfilt`](../d-2/designfilt.md) · [`digitalFilter`](../d-2/digitalFilter.md) · [`highpass`](../g-h/highpass.md) · [`lowpass`](../l/lowpass.md)
<!-- END GENERATED -->

Filter order of a transfer function, SOS matrix or filter object.

## Details

- `filtord(bOrSosOrFilter, a?)` returns the order: `len(b) - 1` as the degree of a transfer function when `a` is given, the SOS section count times 2 for a `nSections x 6` matrix, or the stored `filterOrder` of a `DigitalFilter` (MATLAB `filtord`).
- The order is a non-negative integer.

## Examples

### Basic Examples

```ts
filtord([1, 2, 3], [1, 0.5]); // => 2
```

### Scope

```ts
filtord(digitalFilter({ b: [1, 2, 3], a: [1, 0.5] })); // => 2
```

## See Also

[`digitalFilter`](../d-2/digitalFilter.md) wraps the object form.
