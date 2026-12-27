# polylog

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/polylog.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/polylog.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
polylog(s: number, z: number): number | Complex
polylog(s: ScalarOrComplex, z: ScalarOrComplex): Complex
polylog(s: ScalarOrComplex, z: ScalarOrComplex): number | Complex
```

<!-- END GENERATED -->

Polylogarithm `Li_s(z)`.

## Details

- Full complex analytic continuation across the plane (branch cut `[1, Infinity)`); real inputs on the real region give a real number.

## Examples

### Basic Examples

```ts
polylog(2, 0.5); // => 0.5822405264650125
```

## See Also

[`dilog`](../d/dilog.md), [`MultiplePolyLog`](../m-1/MultiplePolyLog.md).
