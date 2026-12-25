# siegelZ

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/wave-and-other/wave-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/wave-and-other/wave-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
siegelZ(t: f64): f64
```

**See Also:** [`lerchPhi`](../l/lerchPhi.md) · [`riemannSiegelZ`](../q-r/riemannSiegelZ.md)
<!-- END GENERATED -->

Riemann-Siegel Z-function `Z(t)`.

## Details

- `Z(t) = e^{i theta(t)} zeta(1/2 + i t)`, real on the critical line (`riemannSiegelZ` is the alias).

## Examples

### Basic Examples

```ts
siegelZ(1); // => -0.736305462867318
```

### Scope

```ts
siegelZ(3); // => -0.538547138541707
```

## See Also

[`riemannSiegelTheta`](../q-r/riemannSiegelTheta.md), [`ZetaZero`](../y-z/ZetaZero.md).
