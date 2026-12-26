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

Evaluate Spence’s dilogarithm `Li₂(1 − x)` for a real argument.

## Details

- This convention integrates `ln(t)/(1 − t)` from `1` to `x`. The result is positive on `0 ≤ x < 1`, zero at `1`, and negative for `x > 1`.
- For `x < 0`, the result is complex and uses the lower side of the branch cut of `Li₂`.

## Examples

### Basic Examples

```ts
dilog(1); // => 0
dilog(0.5); // => 0.5822405264650125
```

### Properties and Relations

At the endpoints of the interval `[0, 2]`, the values are `π²/6` and `−π²/12`.

```ts
dilog(0); // => 1.6449340668482264
dilog(2); // => -0.8224670334241132
```

### Scope

Inspect the imaginary part on the cut.

```ts
dilog(-1).im; // => -2.177586090303602
```

## See Also

[`polylog`](../p/polylog.md) evaluates `Li₂(x)` with order `2`.
