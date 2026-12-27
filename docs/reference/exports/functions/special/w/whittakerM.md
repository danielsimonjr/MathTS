# whittakerM

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/integrals-and-elliptic/confluent-whittaker.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/integrals-and-elliptic/confluent-whittaker.ts)

**Surfaces:** functions export

**Usage**

```ts
whittakerM(kappa: number, mu: number, z: number): number
```

**See Also:** [`HypergeometricU`](../h-1/HypergeometricU.md) · [`kummerU`](../k-1/kummerU.md) · [`whittakerW`](whittakerW.md)
<!-- END GENERATED -->

Whittaker function of the first kind `M_{kappa, mu}(z)`.

## Details

- DLMF 13.14.2: `exp(-z/2) z^(mu+1/2) 1F1(mu - kappa + 1/2; 2 mu + 1; z)`. `2 mu` must not be a negative integer; `z >= 0`, or negative when `mu + 1/2` is an integer.

## Examples

### Basic Examples

```ts
whittakerM(1, 0.5, 1); // => 0.6065306597126334
```

## See Also

[`whittakerW`](whittakerW.md).
