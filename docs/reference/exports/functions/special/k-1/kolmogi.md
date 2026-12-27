# kolmogi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/kolmogorov-limit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/kolmogorov-limit.ts)

**Surfaces:** functions export

**Usage**

```ts
kolmogi<T extends RealInput>(p: T): RealResult<T>
```

**See Also:** [`kolmogorov`](kolmogorov.md)
<!-- END GENERATED -->

Inverse of the Kolmogorov-Smirnov survival function.

## Details

- The `y` with `kolmogorov(y) = p` (`scipy.special.kolmogi`). `p` outside `[0, 1]` gives `NaN`; `p = 0` gives `Infinity` and `p = 1` gives `0`.

## Examples

### Basic Examples

```ts
kolmogi(0.5); // => 0.8275735551899077
```

## See Also

[`kolmogorov`](kolmogorov.md).
