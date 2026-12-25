# dilog

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/dilog-and-offset-li.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/dilog-and-offset-li.ts)

**Surfaces:** functions export

**Usage**

```ts
dilog(x: number): number | Complex
```

**See Also:** [`Li`](../l/Li.md)
<!-- END GENERATED -->

Dilogarithm `dilog(x) = integral_1^x ln(t)/(1 - t) dt`, MATLAB/SciPy convention.

## Details

- Spence's dilogarithm: `0` at 1, negative below 1, real for every real `x >= 0`. Complex arguments are supported.

## Examples

```ts
dilog(1); // => 0
dilog(0.5); // => 0.5822405264650125
```

## See Also

[`Li`](../l/Li.md).
