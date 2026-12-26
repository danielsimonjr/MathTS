# kolmogorov

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/kolmogorov-limit.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/kolmogorov-limit.ts)

**Surfaces:** functions export

**Usage**

```ts
kolmogorov<T extends RealInput>(y: T): RealResult<T>
```

**See Also:** [`kolmogi`](kolmogi.md)
<!-- END GENERATED -->

Survival function of the two-sided Kolmogorov-Smirnov distribution.

## Details

- `K(y) = 2 sum_{j>=1} (-1)^(j-1) exp(-2 j^2 y^2)` (`scipy.special.kolmogorov`). For a small `y` the Jacobi theta transformation `1 - K(y) = sqrt(2 pi)/y sum exp(-(2j-1)^2 pi^2/(8 y^2))` converges fast, so both tails are accurate.

## Examples

### Basic Examples

```ts
kolmogorov(1); // => 0.26999967167735456
```

## See Also

[`kolmogi`](kolmogi.md).
