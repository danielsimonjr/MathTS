# fromDMS

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-trigonometry`](https://www.npmjs.com/package/@danielsimonjr/mathts-trigonometry)

**Source:** [`trigonometry/src/trig-dispatch/trig-variants.ts`](https://github.com/danielsimonjr/MathTS/blob/main/trigonometry/src/trig-dispatch/trig-variants.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
fromDMS(dms: DMSInput): number
```

**See Also:** [`dmsList`](dmsList.md) · [`gudermannian`](gudermannian.md) · [`haversineFn`](haversineFn.md) · [`inverseGudermannian`](inverseGudermannian.md) · [`inverseHaversine`](inverseHaversine.md) · [`sincUnnormalized`](sincUnnormalized.md)
<!-- END GENERATED -->

Convert a degrees-minutes-seconds representation to decimal degrees.

## Details

- Accepts a 1-, 2-, or 3-element numeric list `[d, m, s]`, a numeric scalar, a `Float64Array` or vector `Matrix`, or a DMS string.
- A DMS string accepts `"40° 26' 46\""`, `"40:26:46"`, and compass suffixes such as `"40°26'46.5\"W"`.
- Sign convention matches `dmsList`: a negative first non-zero component makes the whole angle negative.
- Throws `TypeError` for invalid element types and `RangeError` for a wrong-length or malformed input.

## Examples

### Basic Examples

```ts
fromDMS([40, 26, 46]); // => 40.44611111111111
fromDMS([-12, 20, 42]); // => -12.345
```

### Scope

```ts
fromDMS('40:26:46'); // => 40.44611111111111
fromDMS(12.5); // => 12.5
```

## See Also

[`dmsList`](dmsList.md) for the inverse conversion.
