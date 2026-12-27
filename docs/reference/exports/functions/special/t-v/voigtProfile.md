# voigtProfile

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/gamma-zeta/scipy-scalar-tail.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/gamma-zeta/scipy-scalar-tail.ts)

**Surfaces:** functions export

**Usage**

```ts
voigtProfile(x: number, sigma: number, gamma: number): number
voigtProfile(x: number | Float64Array<ArrayBufferLike>, sigma: number | Float64Array<ArrayBufferLike>, gamma: number | Float64Array<ArrayBufferLike>): Float64Array
voigtProfile(x: BroadcastArg, sigma: BroadcastArg, gamma: BroadcastArg): number[]
```

**See Also:** [`sindg`](../s-1/sindg.md) · [`softplus`](../s-2/softplus.md) · [`tandg`](tandg.md) · [`zetac`](../y-z/zetac.md)
<!-- END GENERATED -->

Voigt profile: the density of the sum of a Gaussian and a Cauchy variable.

## Details

- `Re(w((x + i gamma) / (sigma sqrt(2)))) / (sigma sqrt(2 pi))` with the Faddeeva function `w` (`scipy.special.voigt_profile`).
- `sigma = 0` gives the Cauchy density `gamma / (pi (x^2 + gamma^2))` and `gamma = 0` the normal density; both zero gives `Infinity` at `x = 0` and `0` elsewhere. A negative `sigma` or `gamma` gives `NaN`.
- Each argument may be a flat vector.

## Examples

### Basic Examples

```ts
voigtProfile(0, 1, 0.5); // => 0.27895547038929436
```

### Possible Issues

```ts
voigtProfile(0, -1, 0.5); // => NaN
```

## See Also

[`wofz`](../../../statistics/probability-laws/b-w/wofz.md) evaluates the Faddeeva function in the profile formula.
