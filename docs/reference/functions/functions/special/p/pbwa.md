# pbwa

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/special/ode-functions/parabolic-cylinder-sequences.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/special/ode-functions/parabolic-cylinder-sequences.ts)

**Surfaces:** functions export

**Usage**

```ts
pbwa(a: number, x: number): ValueAndSlope
```

**See Also:** [`pbdnSeq`](pbdnSeq.md) · [`pbdvSeq`](pbdvSeq.md) · [`pbvv`](pbvv.md) · [`pbvvSeq`](pbvvSeq.md)
<!-- END GENERATED -->

Weber parabolic cylinder function `W(a, x)` with its derivative.

## Details

- `scipy.special.pbwa(a, x)`: returns `[W(a, x), W'(a, x)]`, the solution of `y'' = (a - x^2/4) y`, through the asymptotic DLMF 12.14.17 series with the phase-corrected complex value.

## Examples

### Basic Examples

```ts
pbwa(0.5, 1)[0]; // => 0.47413985718436147
```

## See Also

[`pbdv`](pbdv.md) evaluates the parabolic cylinder function `Dᵥ` with its derivative.
