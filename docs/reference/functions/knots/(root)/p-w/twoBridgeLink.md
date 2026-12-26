# twoBridgeLink

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-knots`](https://github.com/danielsimonjr/MathTS/blob/main/knots/README.md)

**Source:** [`knots/src/families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/knots/src/families.ts)

**Surfaces:** package root

**Usage**

```ts
twoBridgeLink(twists: readonly number[]): PlanarDiagram
```

**See Also:** [`pretzelLink`](pretzelLink.md)
<!-- END GENERATED -->

Construct a two-bridge diagram from continued-fraction coefficients.

## Details

The four-plat word alternates powers of generator two and oppositely signed powers of generator one. If the list has even length, split the last term to end on generator two.

## Examples

### Basic Examples

```ts
twoBridgeLink([2, 2]).crossings.length; // => 4
```

### Properties and Relations

An untwisted four-plat has two isolated circles.

```ts
twoBridgeLink([0]).circles; // => 2
```
