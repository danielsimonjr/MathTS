# dmsList

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/trig-variants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/trig-variants.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
dmsList(angle: number | string): DMSTriple
```

**See Also:** [`fromDMS`](fromDMS.md) · [`gudermannian`](gudermannian.md) · [`haversineFn`](haversineFn.md) · [`inverseGudermannian`](inverseGudermannian.md) · [`inverseHaversine`](inverseHaversine.md) · [`sincUnnormalized`](sincUnnormalized.md)
<!-- END GENERATED -->

Convert decimal degrees to a `[degrees, minutes, seconds]` triple.

## Details

- Places the sign on the first non-zero component for negative angles: `dmsList(-12.345)` is `[-12, 20, 42]`.
- Accepts a decimal `number` or a DMS-formatted `string`.
- Non-finite numeric input returns `[NaN, NaN, NaN]`.
- Throws `TypeError` for a non-number/non-string argument and `RangeError` for an unparsable string.

## Examples

### Basic Examples

```ts
dmsList(12.5); // => [12, 30, 0]
dmsList(-0.5); // => [0, -30, 0]
```

### Scope

```ts
dmsList('40:30:0'); // => [40, 30, 0]
```

## See Also

[`fromDMS`](fromDMS.md) for the inverse conversion.
