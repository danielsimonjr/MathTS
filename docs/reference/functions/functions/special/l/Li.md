# Li

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/dilog-and-offset-li.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/dilog-and-offset-li.ts)

**Surfaces:** functions export

**Usage**

```ts
Li(x: number): number
```

**See Also:** [`dilog`](../d/dilog.md)
<!-- END GENERATED -->

Offset logarithmic integral `Li(x) = li(x) - li(2)`.

## Details

- The integral from 2 to `x` of `dt / ln(t)` (Mathcad `Li`): 0 at 2, the pole at 1 gives `-Infinity`, and `x < 0` gives `NaN`.

## Examples

### Basic Examples

```ts
Li(2); // => 0
Li(10); // => 5.120435724669802
```

### Possible Issues

```ts
Li(1); // => -Infinity
```

## See Also

[`dilog`](../d/dilog.md).
